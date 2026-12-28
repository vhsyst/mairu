import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type {
  FileVersion,
  NewItem,
  ReadResult,
  StoredItem,
  StoredVault,
  VaultContents,
  VaultFilesPort,
  VaultItem,
  VaultProblem,
  WriteResult,
} from '../../application/ports'
import type { Vault } from '../../domain/vaults/vault'
import { createId } from './create-id'
import { formatItem, parseItem } from './item-file'
import { errorCode, isMissing, readIfExists, revisionOf, writeSafely } from './safe-write'
import { decodeText } from './text'
import { VaultFileError } from './vault-file-error'
import { ITEM_FOLDERS, kindOfPath, parentPathOf, pathForNew, VAULT_FILE } from './vault-paths'
import { formatVault, parseVault } from './vault-settings-file'

const PARALLEL_READS = 32

const GIT_FILES = {
  '.gitattributes': `* text=auto eol=lf
*.mp3 binary
*.m4a binary
*.wav binary
*.ogg binary
*.opus binary
*.flac binary
`,
  '.gitignore': `*.tmp
.DS_Store
Thumbs.db
desktop.ini
`,
}

type Loaded<T> = { status: 'ready'; text: string; stored: T } | { status: 'problem'; problem: VaultProblem }

/** Lê e grava os arquivos do vault na pasta `root`. */
export class VaultFiles implements VaultFilesPort {
  readonly #root: string
  readonly #newId: () => string
  #lastWrite: Promise<unknown> = Promise.resolve()

  constructor(root: string, newId: () => string = createId) {
    this.#root = root
    this.#newId = newId
  }

  async readAll(): Promise<VaultContents> {
    const vault = await this.#loadVault()
    if (vault.status === 'problem') return vault

    const problems: VaultProblem[] = []
    const paths: string[] = []
    for (const folder of ITEM_FOLDERS) await this.#listItems(folder, paths, problems)

    const results = new Array<ReadResult>(paths.length)
    let next = 0
    const readNext = async () => {
      while (next < paths.length) {
        const index = next++
        results[index] = await this.read(paths[index]!)
      }
    }
    await Promise.all(Array.from({ length: PARALLEL_READS }, readNext))

    const byId = new Map<string, StoredItem[]>()
    for (const result of results) {
      if (result.status === 'problem') {
        problems.push(result.problem)
        continue
      }
      const { id } = result.item.value
      const sameId = byId.get(id)
      if (sameId) sameId.push(result.item)
      else byId.set(id, [result.item])
    }

    const items: StoredItem[] = []
    for (const [id, sameId] of byId) {
      if (sameId.length === 1) items.push(...sameId)
      else problems.push(...sameId.map(({ path }) => new VaultFileError('duplicate-id', id).toProblem(path)))
    }
    return { status: 'ready', vault: vault.stored, items, problems }
  }

  async read(path: string): Promise<ReadResult> {
    const loaded = await this.#loadItem(path)
    return loaded.status === 'ready' ? { status: 'ready', item: loaded.stored } : loaded
  }

  createVault(vault: Vault): Promise<WriteResult<StoredVault>> {
    return this.#inOrder(async () => {
      const text = attempt(VAULT_FILE, () => formatVault(vault, null))
      if (typeof text !== 'string') return text
      if ((await readIfExists(join(this.#root, VAULT_FILE))) !== null) return { status: 'changed-outside' }
      // O mairu.json vem por último: só com ele a pasta passa a ser um vault.
      for (const [name, content] of Object.entries(GIT_FILES))
        await writeSafely(join(this.#root, name), Buffer.from(content), null)
      return this.#write(VAULT_FILE, text, null, (revision) => ({ revision, value: vault }))
    })
  }

  saveVault(revision: string, vault: Vault): Promise<WriteResult<StoredVault>> {
    return this.#inOrder(async () => {
      const current = await this.#loadVault()
      if (current.status === 'problem') return current
      if (current.stored.revision !== revision) return { status: 'changed-outside' }

      const text = attempt(VAULT_FILE, () => formatVault(vault, current.text))
      if (typeof text !== 'string') return text
      if (text === current.text) return { status: 'saved', stored: current.stored }
      return this.#write(VAULT_FILE, text, revision, (newRevision) => ({ revision: newRevision, value: vault }))
    })
  }

  create(newItem: NewItem): Promise<WriteResult<StoredItem>> {
    return this.#inOrder(async () => {
      const vault = await this.#loadVault()
      if (vault.status === 'problem') return vault
      if ('parentPath' in newItem) {
        const parentKind = newItem.kind === 'card' ? 'deck' : 'story'
        if (kindOfPath(newItem.parentPath) !== parentKind) throw new Error(`Invalid parent: ${newItem.parentPath}`)
        // Sem isto, um deck apagado por fora voltaria como uma pasta sem deck.md.
        const parent = await this.#loadItem(newItem.parentPath)
        if (parent.status === 'problem') return parent
      }

      // A checagem do conteúdo vem antes do caminho, que usa o id e a data.
      const item = { kind: newItem.kind, value: newItem.value } as VaultItem
      const formatted = attempt(null, () => formatItem(item, null, this.#newId))
      if ('status' in formatted) return formatted
      const path = pathForNew(newItem)
      return this.#write(path, formatted.text, null, (revision) => toStored(path, revision, formatted.item))
    })
  }

  save({ path, revision }: FileVersion, item: VaultItem): Promise<WriteResult<StoredItem>> {
    return this.#inOrder(async () => {
      const vault = await this.#loadVault()
      if (vault.status === 'problem') return vault
      const current = await this.#loadItem(path)
      if (current.status === 'problem')
        return current.problem.reason === 'missing' ? { status: 'changed-outside' } : current
      if (current.stored.revision !== revision) return { status: 'changed-outside' }

      const { kind, value } = current.stored
      if (item.kind !== kind || item.value.id !== value.id) throw new Error(`Another item is stored in ${path}`)
      const original = { text: current.text, item: { kind, value } as VaultItem }
      const formatted = attempt(path, () => formatItem(item, original, this.#newId))
      if ('status' in formatted) return formatted
      if (formatted.text === current.text) return { status: 'saved', stored: current.stored }
      return this.#write(path, formatted.text, revision, (newRevision) =>
        toStored(path, newRevision, formatted.item),
      )
    })
  }

  /** Uma gravação por vez: duas ao mesmo tempo poderiam passar juntas pela conferência. */
  #inOrder<T>(action: () => Promise<T>): Promise<T> {
    const result = this.#lastWrite.then(action)
    this.#lastWrite = result.catch(() => undefined)
    return result
  }

  async #write<T>(
    path: string,
    text: string,
    expected: string | null,
    toResult: (revision: string) => T,
  ): Promise<WriteResult<T>> {
    const bytes = Buffer.from(text)
    const outcome = await writeSafely(join(this.#root, path), bytes, expected)
    return outcome === 'written' ? { status: 'saved', stored: toResult(revisionOf(bytes)) } : { status: outcome }
  }

  #loadVault(): Promise<Loaded<StoredVault>> {
    return this.#load(VAULT_FILE, (text, revision) => ({ revision, value: parseVault(text) }))
  }

  #loadItem(path: string): Promise<Loaded<StoredItem>> {
    const kind = kindOfPath(path)
    if (kind === null) throw new Error(`Not an item path: ${path}`)
    return this.#load(path, (text, revision) => toStored(path, revision, parseItem(kind, text)))
  }

  async #load<T>(path: string, parse: (text: string, revision: string) => T): Promise<Loaded<T>> {
    try {
      const bytes = await readFile(join(this.#root, path))
      const text = decodeText(bytes)
      return { status: 'ready', text, stored: parse(text, revisionOf(bytes)) }
    } catch (error) {
      return { status: 'problem', problem: toFileError(error).toProblem(path) }
    }
  }

  /** Links simbólicos não são seguidos: poderiam sair do vault. */
  async #listItems(folder: string, paths: string[], problems: VaultProblem[]): Promise<void> {
    let entries
    try {
      entries = await readdir(join(this.#root, folder), { withFileTypes: true })
    } catch (error) {
      // Pasta ausente é o mesmo que vazia: o git não guarda pastas vazias.
      if (!isMissing(error)) problems.push(toFileError(error).toProblem(folder))
      return
    }
    for (const entry of entries) {
      const path = `${folder}/${entry.name}`
      if (entry.isDirectory()) await this.#listItems(path, paths, problems)
      else if (entry.isFile() && kindOfPath(path) !== null) paths.push(path)
    }
  }
}

function toStored(path: string, revision: string, item: VaultItem): StoredItem {
  return { ...item, path, revision, parentPath: parentPathOf(path) }
}

/** Erros sem código do sistema são falhas do próprio app e não viram problema do arquivo. */
function toFileError(error: unknown): VaultFileError {
  if (error instanceof VaultFileError) return error
  if (isMissing(error)) return new VaultFileError('missing')
  if (errorCode(error) === 'UNKNOWN') throw error
  return new VaultFileError('unreadable', errorCode(error))
}

/** Prepara o texto a gravar. Se o conteúdo não servir, devolve a recusa. */
function attempt<T>(path: string | null, format: () => T): T | { status: 'rejected'; problem: VaultProblem } {
  try {
    return format()
  } catch (error) {
    if (!(error instanceof VaultFileError)) throw error
    return { status: 'rejected', problem: error.toProblem(path ?? '') }
  }
}
