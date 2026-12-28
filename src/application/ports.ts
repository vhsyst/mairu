import type { Card } from '../domain/decks/card'
import type { Deck } from '../domain/decks/deck'
import type { HistoryEvent } from '../domain/history/history-event'
import type { ListeningSession } from '../domain/listening/listening-session'
import type { Note } from '../domain/notes/note'
import type { Schedule } from '../domain/review/schedule'
import type { Story } from '../domain/stories/story'
import type { RecentVault } from '../domain/vaults/recent-vaults'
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

export type StoredItemOf<K extends ItemKind> = Extract<StoredItem, { kind: K }>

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

export interface SyncProgress {
  phase: 'reading' | 'scheduling'
  done: number
  total: number
}

export type SyncResult =
  | {
      status: 'ready'
      vault: StoredVault
      /** Arquivos lidos de novo ou que saíram do vault. */
      changedFiles: number
      scheduledCards: number
    }
  /** Sem um `mairu.json` válido, o índice não pode ser consultado. */
  | { status: 'problem'; problem: VaultProblem }

/** O que `buildDailyQueue` precisa saber de cada card. */
export interface IndexedCard {
  id: string
  created: string
  deckPath: string
  schedule: Schedule | null
}

/**
 * O índice do vault aberto, que pode ser refeito a qualquer momento (RN-48). As consultas só valem
 * depois do primeiro `sync`. Grave sempre no arquivo primeiro e aqui depois.
 */
export interface VaultIndexPort {
  /** Lê o que mudou por fora. Chame ao abrir o vault, ao voltar para a janela e ao salvar o `mairu.json`. */
  sync(onProgress?: (progress: SyncProgress) => void): Promise<SyncResult>
  /** Descarta tudo e lê o vault inteiro de novo. */
  rebuild(onProgress?: (progress: SyncProgress) => void): Promise<SyncResult>
  items<K extends ItemKind>(kind: K): StoredItemOf<K>[]
  /** `null` se não existe ou se o id está repetido. */
  item(id: string): StoredItem | null
  /** Todos os cards, como `buildDailyQueue` precisa. */
  cards(): IndexedCard[]
  scheduleOf(cardId: string): Schedule | null
  problems(): VaultProblem[]
  /** Um item que `VaultFilesPort` acabou de salvar. */
  saveItem(item: StoredItem): Promise<void>
  /** Um evento que `HistoryPort` acabou de gravar em `path`. Recalcula os cards afetados. */
  addEvent(path: string, event: HistoryEvent): Promise<void>
  close(): Promise<void>
}

/**
 * `free`: vazia, ou só com arquivos ocultos, README e LICENSE, como um repositório recém-clonado.
 * `occupied`: tem outros arquivos e não é um vault.
 */
export type VaultFolderState = 'missing' | 'free' | 'vault' | 'occupied'

/** A pasta escolhida para um vault, que ainda pode não ser um. */
export interface VaultFolderPort {
  state(): Promise<VaultFolderState>
}

/** Os vaults recentes, guardados nesta máquina e fora dos vaults. O primeiro é o último usado. */
export interface RecentVaultsPort {
  list(): Promise<RecentVault[]>
  /** Põe no topo da lista. */
  add(vault: RecentVault): Promise<void>
  /** Não toca na pasta do vault (RN-53). */
  remove(path: string): Promise<void>
}
