import type { Card } from '../domain/decks/card'
import type { Deck } from '../domain/decks/deck'
import type { HistoryEvent } from '../domain/history/history-event'
import type { ListeningSession } from '../domain/listening/listening-session'
import type { Note } from '../domain/notes/note'
import type { Story } from '../domain/stories/story'
import type { Vault } from '../domain/vaults/vault'

export interface ItemByKind {
  story: Story
  note: Note
  deck: Deck
  card: Card
  listening: ListeningSession
}

export type ItemKind = keyof ItemByKind

export type VaultItem = { [K in ItemKind]: { kind: K; value: ItemByKind[K] } }[ItemKind]

/** Identifica o conteúdo exato que foi lido, para perceber mudanças feitas por fora. */
export interface FileVersion {
  /** Relativo ao vault e separado por `/`. */
  path: string
  revision: string
}

export type StoredItem = VaultItem &
  FileVersion & {
    /** Arquivo da história de uma nota ou do deck de um card. */
    parentPath: string | null
  }

export interface StoredVault {
  revision: string
  value: Vault
}

export type ProblemReason =
  | 'git-conflict'
  | 'invalid-encoding'
  | 'invalid-frontmatter'
  | 'invalid-json'
  | 'invalid-field'
  | 'invalid-marker'
  | 'ambiguous-text'
  | 'duplicate-id'
  | 'newer-format'
  | 'missing'
  | 'unreadable'

export interface VaultProblem {
  /** Vazio quando a recusa é de um item novo, que ainda não tem arquivo. */
  path: string
  reason: ProblemReason
  /** Campo, id ou código do erro, quando ajuda a achar o problema. */
  detail: string | null
  /** Só no histórico: a linha com problema, a partir de 1. */
  line?: number
}

export type VaultContents =
  | { status: 'ready'; vault: StoredVault; items: StoredItem[]; problems: VaultProblem[] }
  /** Sem um `mairu.json` válido e de versão conhecida, nada mais é lido (RN-54). */
  | { status: 'problem'; problem: VaultProblem }

export type VaultReadResult =
  | { status: 'ready'; vault: StoredVault }
  | { status: 'problem'; problem: VaultProblem }

export type ReadResult = { status: 'ready'; item: StoredItem } | { status: 'problem'; problem: VaultProblem }

/** Só `saved` pode ter tocado no disco. Falhas do sistema, como disco cheio, são lançadas como erro. */
export type WriteResult<T> =
  | { status: 'saved'; stored: T }
  /** O arquivo em disco não é mais o que foi lido, ou já existe um no lugar do novo. */
  | { status: 'changed-outside' }
  /** O arquivo em disco, ou o vault, tem um problema (RN-52, RN-54). */
  | { status: 'problem'; problem: VaultProblem }
  /** O conteúdo enviado não pode ser gravado: ele não seria lido de volta igual. */
  | { status: 'rejected'; problem: VaultProblem }

export type NewItem =
  | Extract<VaultItem, { kind: 'story' | 'deck' | 'listening' }>
  | (Extract<VaultItem, { kind: 'note' | 'card' }> & { parentPath: string })

/** Os arquivos do vault aberto, sem o histórico. */
export interface VaultFilesPort {
  /** Itens com id repetido vêm só em `problems`, e por isso não devem ser salvos. */
  readAll(): Promise<VaultContents>
  readVault(): Promise<VaultReadResult>
  read(path: string): Promise<ReadResult>
  /** Cria o `mairu.json` e os arquivos do git em uma pasta que ainda não é um vault. */
  createVault(vault: Vault): Promise<WriteResult<StoredVault>>
  saveVault(revision: string, vault: Vault): Promise<WriteResult<StoredVault>>
  create(item: NewItem): Promise<WriteResult<StoredItem>>
  save(version: FileVersion, item: VaultItem): Promise<WriteResult<StoredItem>>
}

/** Um arquivo do histórico. As linhas válidas contam mesmo que outras tenham problema. */
export interface HistoryFileContents {
  /** Relativo ao vault e separado por `/`. */
  path: string
  events: HistoryEvent[]
  problems: VaultProblem[]
}

/** Só `saved` tocou no disco. Falhas do sistema, como disco cheio, são lançadas como erro. */
export type AppendResult =
  | { status: 'saved'; path: string }
  /** O arquivo desta instalação, ou o vault, tem um problema (RN-52, RN-54). */
  | { status: 'problem'; problem: VaultProblem }
  /** O evento tem um campo inválido. */
  | { status: 'rejected'; problem: VaultProblem }

/** O histórico do vault aberto. Ele só recebe acréscimos (RN-49). */
export interface HistoryPort {
  /** Os eventos como estão nos arquivos. Use `mergeHistory` para juntá-los. */
  readAll(): Promise<HistoryFileContents[]>
  read(path: string): Promise<HistoryFileContents>
  /** Grava no arquivo desta instalação, no mês do evento. */
  append(event: HistoryEvent): Promise<AppendResult>
}
