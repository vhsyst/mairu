import { createHash, randomBytes } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, open, rename, rm, stat } from 'node:fs/promises'
import { extname, join, parse } from 'node:path'
import { pipeline } from 'node:stream/promises'
import type { AddAudioResult, AudioFilesPort } from '../../application/ports'
import { createSlug } from '../../domain/vaults/slug'
import { isMissing } from '../vault/safe-write'
import type { MoveToTrash } from '../vault/vault-files'
import { checkAudioSource } from './check-audio-source'
import { resolveAudioPath } from './resolve-audio-path'

const AUDIO_FOLDER = 'audio'

/** Os áudios do vault em `root`. O nome vem do conteúdo, então o mesmo áudio nunca é copiado duas vezes. */
export class AudioFiles implements AudioFilesPort {
  readonly #root: string
  readonly #moveToTrash: MoveToTrash

  constructor(root: string, moveToTrash: MoveToTrash) {
    this.#root = root
    this.#moveToTrash = moveToTrash
  }

  async add(source: string): Promise<AddAudioResult> {
    const check = await checkAudioSource(source)
    if (check === 'unsupported') return { status: 'refused', reason: 'audio-unsupported' }
    if (check !== 'accepted') return { status: 'refused', reason: 'audio-missing' }
    const extension = extname(source).toLowerCase()

    const folder = join(this.#root, AUDIO_FOLDER)
    await mkdir(folder, { recursive: true })
    const temporary = join(folder, `${randomBytes(8).toString('hex')}.tmp`)
    try {
      const hash = await copyWithHash(source, temporary)
      const path = `${AUDIO_FOLDER}/${fileName(parse(source).name, hash.slice(0, 8))}${extension}`
      const target = join(this.#root, path)
      if (await isFile(target)) {
        // Um arquivo alterado por fora, com o nome de outro conteúdo, não pode ser usado nem substituído.
        if ((await hashOf(target)) !== hash) throw new Error(`Another audio is stored in ${path}`)
        return { status: 'added', path, isNew: false }
      }
      await rename(temporary, target)
      return { status: 'added', path, isNew: true }
    } finally {
      await rm(temporary, { force: true }).catch(() => undefined)
    }
  }

  async discard(path: string): Promise<void> {
    if (await this.#exists(path)) await rm(join(this.#root, path))
  }

  async trash(path: string): Promise<void> {
    if (await this.#exists(path)) await this.#moveToTrash(join(this.#root, path))
  }

  /** O caminho vem de um arquivo do vault: só vale se for mesmo um áudio na pasta dos áudios. */
  async #exists(path: string): Promise<boolean> {
    return path.startsWith(`${AUDIO_FOLDER}/`) && (await resolveAudioPath(this.#root, path)).status === 'found'
  }
}

/** Escolher um áudio que já está no vault não acrescenta outro hash ao nome. */
function fileName(name: string, hash: string): string {
  const slug = createSlug(name.endsWith(`-${hash}`) ? name.slice(0, -hash.length - 1) : name)
  return slug === '' ? hash : `${slug}-${hash}`
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  } catch (error) {
    if (isMissing(error)) return false
    throw error
  }
}

async function copyWithHash(source: string, target: string): Promise<string> {
  const hash = createHash('sha256')
  const file = await open(target, 'wx')
  try {
    for await (const chunk of createReadStream(source) as AsyncIterable<Buffer>) {
      hash.update(chunk)
      await file.writeFile(chunk)
    }
    await file.sync()
  } finally {
    await file.close()
  }
  return hash.digest('hex')
}

async function hashOf(path: string): Promise<string> {
  const hash = createHash('sha256')
  await pipeline(createReadStream(path), hash)
  return hash.digest('hex')
}
