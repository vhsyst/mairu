import { createHash } from 'node:crypto'
import { mkdir, readdir, realpath, rename } from 'node:fs/promises'
import { join, sep } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import type { BackupProgress, BackupsPort } from '../../application/ports'
import type { Backup } from '../../domain/backups/backup'
import { createSlug } from '../../domain/vaults/slug'
import type { Vault } from '../../domain/vaults/vault'
import { pathKeyOf } from '../index/index-path'
import { isMissing, retryWhileBusy, syncFolder } from '../vault/safe-write'
import type { BackupTask } from './copy-vault'

/** Executa a tarefa, no app em um worker e nos testes aqui mesmo. */
export type RunBackupTask = (task: BackupTask, onProgress: (progress: BackupProgress) => void) => Promise<void> | void

// Como `2026-12-31 08h15m30 v0.2.0`. O Windows não aceita `:` em nomes.
const NAME = /^(\d{4}-\d{2}-\d{2}) (\d{2})h(\d{2})m(\d{2}) v(.+)$/
/** Uma cópia pela metade, ou sendo apagada. Nunca conta como cópia. */
const TEMPORARY = 'tmp-'

/**
 * Quanto esperar entre copiar e garantir a cópia no disco. O sistema grava sozinho em cerca de 30 s, e
 * depois disso conferir 23 mil arquivos leva 0,1 s. Forçar logo levava de 12 a 50 s de disco ocupado.
 */
const SETTLE_MS = 40_000

/** A pasta com as cópias de todos os vaults, dentro da pasta de dados do app. */
export const backupsFolderOf = (dataFolder: string) => join(dataFolder, 'backups')

/** Se a pasta é uma das cópias, ou está dentro de uma. Segue links simbólicos. */
export async function isInsideBackups(dataFolder: string, path: string): Promise<boolean> {
  const [folder, target] = await Promise.all([realKeyOf(backupsFolderOf(dataFolder)), realKeyOf(path)])
  return target === folder || target.startsWith(folder + sep)
}

/** As cópias do vault em `root`. Dois clones do mesmo vault têm pastas separadas. */
export class VaultBackups implements BackupsPort {
  readonly #root: string
  readonly #parent: string
  readonly #slug: string
  /** O que identifica a pasta. O nome do vault, antes disto, é só para quem a procura. */
  readonly #key: string
  readonly #run: RunBackupTask
  readonly #settleMs: number

  constructor(
    dataFolder: string,
    root: string,
    vault: Pick<Vault, 'id' | 'name'>,
    run: RunBackupTask,
    settleMs = SETTLE_MS,
  ) {
    this.#root = root
    this.#parent = backupsFolderOf(dataFolder)
    this.#slug = createSlug(vault.name)
    this.#key = `${vault.id}-${createHash('sha256').update(pathKeyOf(root)).digest('hex').slice(0, 8)}`
    this.#run = run
    this.#settleMs = settleMs
  }

  /** A pasta das cópias deste vault, que pode ainda não existir. Continua a mesma se ele mudar de nome. */
  async folder(): Promise<string> {
    const names = await readNames(this.#parent)
    const existing = names.find((name) => name === this.#key || name.endsWith(`-${this.#key}`))
    return join(this.#parent, existing ?? (this.#slug === '' ? this.#key : `${this.#slug}-${this.#key}`))
  }

  async list(): Promise<Backup[]> {
    return (await readNames(await this.folder())).flatMap((name) => parseName(name) ?? [])
  }

  async copy(backup: Backup, onProgress: (progress: BackupProgress) => void = () => {}): Promise<void> {
    const folder = await this.folder()
    await mkdir(folder, { recursive: true })
    // O que sobrou de uma cópia interrompida, como ao fechar o app no meio.
    for (const name of await readNames(folder))
      if (name.startsWith(TEMPORARY)) await this.#run({ type: 'remove', path: join(folder, name) }, () => {})

    const temporary = join(folder, TEMPORARY + formatName(backup))
    await this.#removeIfFails(temporary, () =>
      this.#run({ type: 'copy', root: this.#root, target: temporary }, onProgress),
    )
  }

  async complete(backup: Backup): Promise<void> {
    const folder = await this.folder()
    const temporary = join(folder, TEMPORARY + formatName(backup))
    await this.#removeIfFails(temporary, async () => {
      await wait(this.#settleMs, undefined, { ref: false })
      await this.#run({ type: 'flush', path: temporary }, () => {})
      await retryWhileBusy(() => rename(temporary, join(folder, formatName(backup))))
    })
    await syncFolder(folder)
  }

  /** Com o disco cheio, a metade copiada não pode ficar ocupando espaço. */
  async #removeIfFails(temporary: string, action: () => Promise<void> | void): Promise<void> {
    try {
      await action()
    } catch (error) {
      try {
        await this.#run({ type: 'remove', path: temporary }, () => {})
      } catch {
        // A próxima cópia tenta de novo. A causa que importa é a primeira.
      }
      throw error
    }
  }

  async remove(backup: Backup): Promise<void> {
    const folder = await this.folder()
    const temporary = join(folder, TEMPORARY + formatName(backup))
    // Primeiro o nome: apagada só em parte, ela ainda pareceria completa.
    await retryWhileBusy(() => rename(join(folder, formatName(backup)), temporary))
    await this.#run({ type: 'remove', path: temporary }, () => {})
  }
}

function formatName({ at, version }: Backup): string {
  const [day, time = ''] = at.split('T')
  const [hours, minutes, seconds] = time.split(':')
  return `${day} ${hours}h${minutes}m${seconds} v${version}`
}

function parseName(name: string): Backup | null {
  const match = NAME.exec(name)
  if (!match) return null
  const [, day, hours, minutes, seconds, version = ''] = match
  const at = `${day}T${hours}:${minutes}:${seconds}`
  return Number.isNaN(Date.parse(`${at}Z`)) ? null : { at, version }
}

/** As subpastas. Nenhuma, se a pasta não existir. */
async function readNames(folder: string): Promise<string[]> {
  try {
    const entries = await readdir(folder, { withFileTypes: true })
    return entries.filter((entry) => entry.isDirectory()).map(({ name }) => name)
  } catch (error) {
    if (isMissing(error)) return []
    throw error
  }
}

async function realKeyOf(path: string): Promise<string> {
  return pathKeyOf(await realpath(path).catch(() => path))
}
