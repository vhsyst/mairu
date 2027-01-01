import { readFile } from 'node:fs/promises'
import { dirname, join, posix } from 'node:path'
import type {
  FileVersion,
  MoveResult,
  NewItem,
  ReadResult,
  RemoveResult,
  StoredItem,
  StoredVault,
  VaultContents,
  VaultFilesPort,
  VaultItem,
  VaultProblem,
  VaultReadResult,
  WriteResult,
} from '../../application/ports'
import type { Vault } from '../../domain/vaults/vault'
import { createId } from './create-id'
import { formatItem, parseItem } from './item-file'
import { inParallel } from './in-parallel'
import { listItemFiles, listItemsIn } from './list-files'
import { moveSafely, readIfExists, revisionOf, writeSafely } from './safe-write'
import { decodeText } from './text'
import { toFileError, VaultFileError } from './vault-file-error'
import { kindOfPath, parentPathOf, pathForNew, VAULT_FILE } from './vault-paths'
import { formatVault, parseVault } from './vault-settings-file'
import { createWriteQueue } from './write-queue'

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

const CHANGED = { status: 'changed-outside' } as const

type Loaded<T> = { status: 'ready'; text: string; stored: T } | { status: 'problem'; problem: VaultProblem }

/** Move um arquivo ou pasta para a lixeira do sistema. Se não conseguir, lança um erro. */
export type MoveToTrash = (path: string) => Promise<void>

const noTrash: MoveToTrash = () => Promise.reject(new Error('No trash is available here'))

/** Lê e grava os arquivos do vault na pasta `root`. */
export class VaultFiles implements VaultFilesPort {
  readonly #root: string
  readonly #newId: () => string
  readonly #moveToTrash: MoveToTrash
  /** Duas gravações ao mesmo tempo poderiam passar juntas pela conferência. */
  readonly #inOrder = createWriteQueue()

  constructor(root: string, newId: () => string = createId, moveToTrash: MoveToTrash = noTrash) {
    this.#root = root
    this.#newId = newId
    this.#moveToTrash = moveToTrash
  }

  async readAll(): Promise<VaultContents> {
    const vault = await this.#loadVault()
    if (vault.status === 'problem') return vault

    const { paths, problems } = await listItemFiles(this.#root)
    const results = await inParallel(paths, (path) => this.read(path))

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

  /** Só o `mairu.json`. Sem ele, nada mais pode ser lido (RN-54). */
  async readVault(): Promise<VaultReadResult> {
    const loaded = await this.#loadVault()
    return loaded.status === 'ready' ? { status: 'ready', vault: loaded.stored } : loaded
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

  canStore(item: VaultItem): boolean {
    return !('status' in attempt(null, () => formatItem(item, null, this.#newId)))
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

  moveCard(card: FileVersion, deckPath: string): Promise<MoveResult> {
    return this.#inOrder(async () => {
      if (kindOfPath(card.path) !== 'card') throw new Error(`Not a card: ${card.path}`)
      if (kindOfPath(deckPath) !== 'deck') throw new Error(`Not a deck: ${deckPath}`)
      const vault = await this.#loadVault()
      if (vault.status === 'problem') return vault
      const current = await this.#loadItem(card.path)
      if (current.status === 'problem') return current.problem.reason === 'missing' ? CHANGED : current
      if (current.stored.revision !== card.revision) return CHANGED
      // Sem isto, um deck apagado por fora voltaria como uma pasta sem deck.md.
      const deck = await this.#loadItem(deckPath)
      if (deck.status === 'problem') return deck.problem.reason === 'missing' ? CHANGED : deck

      // O nome do arquivo não muda, mesmo que alguém o tenha trocado por fora.
      const path = posix.join(posix.dirname(deckPath), 'cards', posix.basename(card.path))
      const outcome = await moveSafely(join(this.#root, card.path), join(this.#root, path), card.revision)
      if (outcome !== 'moved') return { status: outcome }
      const { kind, value } = current.stored
      return { status: 'moved', stored: toStored(path, card.revision, { kind, value } as VaultItem) }
    })
  }

  removeCard(card: FileVersion): Promise<RemoveResult> {
    return this.#inOrder(async () => {
      if (kindOfPath(card.path) !== 'card') throw new Error(`Not a card: ${card.path}`)
      return (await this.#findChange([card])) ?? this.#remove(card.path)
    })
  }

  removeListening(session: FileVersion): Promise<RemoveResult> {
    return this.#inOrder(async () => {
      if (kindOfPath(session.path) !== 'listening') throw new Error(`Not a listening session: ${session.path}`)
      return (await this.#findChange([session])) ?? this.#remove(session.path)
    })
  }

  removeTranslation(translation: FileVersion): Promise<RemoveResult> {
    return this.#inOrder(async () => {
      if (kindOfPath(translation.path) !== 'translation') throw new Error(`Not a translation: ${translation.path}`)
      return (await this.#findChange([translation])) ?? this.#remove(translation.path)
    })
  }

  removeNote(note: FileVersion): Promise<RemoveResult> {
    return this.#inOrder(async () => {
      if (kindOfPath(note.path) !== 'note') throw new Error(`Not a note: ${note.path}`)
      return (await this.#findChange([note])) ?? this.#remove(note.path)
    })
  }

  removeDeck(deck: FileVersion, cards: readonly FileVersion[]): Promise<RemoveResult> {
    if (kindOfPath(deck.path) !== 'deck') throw new Error(`Not a deck: ${deck.path}`)
    return this.#removeFolder(deck, cards)
  }

  removeStory(story: FileVersion, others: readonly FileVersion[]): Promise<RemoveResult> {
    if (kindOfPath(story.path) !== 'story') throw new Error(`Not a story: ${story.path}`)
    return this.#removeFolder(story, others)
  }

  /** A pasta de `item`, que só pode ter ele e `children`. */
  #removeFolder(item: FileVersion, children: readonly FileVersion[]): Promise<RemoveResult> {
    return this.#inOrder(async () => {
      const folder = dirname(item.path)
      const { paths, problems } = await listItemsIn(this.#root, [folder])
      if (problems[0]) return { status: 'problem', problem: problems[0] }

      const expected = [item, ...children]
      const known = new Set(expected.map(({ path }) => path))
      const added = paths.filter((path) => !known.has(path))
      // Um card ou uma nota que apareceu depois da confirmação não pode ir junto (RN-15).
      if (added.length > 0) return { status: 'changed-outside' }
      return (await this.#findChange(expected)) ?? this.#remove(folder)
    })
  }

  /** `null` se os arquivos ainda são os que foram lidos, e o vault pode ser alterado. */
  async #findChange(versions: readonly FileVersion[]): Promise<Exclude<RemoveResult, { status: 'removed' }> | null> {
    const vault = await this.#loadVault()
    if (vault.status === 'problem') return vault
    const results = await inParallel([...versions], async ({ path, revision }) => {
      const current = await this.#loadItem(path)
      if (current.status === 'ready') return current.stored.revision === revision ? null : CHANGED
      return current.problem.reason === 'missing' ? CHANGED : current
    })
    return results.find((result) => result !== null) ?? null
  }

  async #remove(path: string): Promise<RemoveResult> {
    await this.#moveToTrash(join(this.#root, path))
    return { status: 'removed' }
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
}

function toStored(path: string, revision: string, item: VaultItem): StoredItem {
  return { ...item, path, revision, parentPath: parentPathOf(path) }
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
