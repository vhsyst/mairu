import type { Backup } from '../domain/backups/backup'
import type { Card } from '../domain/decks/card'
import type { Deck } from '../domain/decks/deck'
import type { HistoryEvent, ReviewEvent, StoryHistoryEvent } from '../domain/history/history-event'
import type { ListeningSession } from '../domain/listening/listening-session'
import type { Note } from '../domain/notes/note'
import type { Period } from '../domain/review/period'
import type { Schedule } from '../domain/review/schedule'
import type { SearchQuery } from '../domain/search/search-query'
import type { Story } from '../domain/stories/story'
import type { StoryTranslation } from '../domain/stories/translation'
import type { LanguageChoice } from '../domain/language/language'
import type { Theme } from '../domain/theme/theme'
import type { RecentVault } from '../domain/vaults/recent-vaults'
import type { Vault } from '../domain/vaults/vault'

export interface ItemByKind {
  story: Story
  translation: StoryTranslation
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
    /** Arquivo da história de uma nota ou tradução, ou do deck de um card. */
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
  | (Extract<VaultItem, { kind: 'note' | 'card' | 'translation' }> & { parentPath: string })

/** Só `removed` tocou no disco. Se a lixeira falhar, o erro é lançado e nada sai do lugar. */
export type RemoveResult =
  | { status: 'removed' }
  /** O que está em disco não é mais o que foi lido. */
  | { status: 'changed-outside' }
  | { status: 'problem'; problem: VaultProblem }

/** Só `moved` tocou no disco. */
export type MoveResult =
  | { status: 'moved'; stored: StoredItem }
  /** O card ou o deck mudou, ou já existe um arquivo com esse nome no destino. */
  | { status: 'changed-outside' }
  | { status: 'problem'; problem: VaultProblem }

/** Os arquivos do vault aberto, sem o histórico. */
export interface VaultFilesPort {
  /** Itens com id repetido vêm só em `problems`, e por isso não devem ser salvos. */
  readAll(): Promise<VaultContents>
  readVault(): Promise<VaultReadResult>
  read(path: string): Promise<ReadResult>
  /** Cria o `mairu.json` e os arquivos do git em uma pasta que ainda não é um vault. */
  createVault(vault: Vault): Promise<WriteResult<StoredVault>>
  saveVault(revision: string, vault: Vault): Promise<WriteResult<StoredVault>>
  /** Se o conteúdo seria lido de volta igual. Não confere o disco. */
  canStore(item: VaultItem): boolean
  create(item: NewItem): Promise<WriteResult<StoredItem>>
  save(version: FileVersion, item: VaultItem): Promise<WriteResult<StoredItem>>
  /** Leva o arquivo do card para a pasta de outro deck, sem regravar o conteúdo. */
  moveCard(card: FileVersion, deckPath: string): Promise<MoveResult>
  /** Move o arquivo do card para a lixeira do sistema. */
  removeCard(card: FileVersion): Promise<RemoveResult>
  /** Move o arquivo da sessão de MAR para a lixeira do sistema. */
  removeListening(session: FileVersion): Promise<RemoveResult>
  /** Move o arquivo do grifo ou post-it para a lixeira do sistema. */
  removeNote(note: FileVersion): Promise<RemoveResult>
  /** Move o arquivo das traduções para a lixeira do sistema. */
  removeTranslation(translation: FileVersion): Promise<RemoveResult>
  /** Move a pasta do deck para a lixeira. `cards` são todos os cards que devem estar nela. */
  removeDeck(deck: FileVersion, cards: readonly FileVersion[]): Promise<RemoveResult>
  /** Move a pasta da história para a lixeira. `others` são as notas e a tradução que devem estar nela. */
  removeStory(story: FileVersion, others: readonly FileVersion[]): Promise<RemoveResult>
}

export type AddAudioResult =
  /** `isNew` é falso se o vault já tinha o mesmo arquivo. */
  | { status: 'added'; path: string; isNew: boolean }
  | { status: 'refused'; reason: 'audio-missing' | 'audio-unsupported' }

/** Os áudios do vault aberto, que nunca são alterados. */
export interface AudioFilesPort {
  /** Copia para dentro do vault o arquivo escolhido (RN-35). */
  add(source: string): Promise<AddAudioResult>
  /** Apaga uma cópia recém-criada por `add`, que nenhum item chegou a usar. */
  discard(path: string): Promise<void>
  /** Move para a lixeira do sistema. Não faz nada se o arquivo não existir. */
  trash(path: string): Promise<void>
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
export type SearchableKind = Exclude<ItemKind, 'listening'>

/** O que foi achado de cada tipo, do mais relevante ao menos. */
export type SearchMatches = Record<
  SearchableKind,
  {
    /** Quantos existem, também os que passaram do limite. */
    total: number
    /** `parentId` é o id do deck de um card ou da história de uma nota ou tradução. */
    matches: { item: StoredItem; parentId: string | null }[]
  }
>

export interface VaultIndexPort {
  /** Lê o que mudou por fora. Chame ao abrir o vault, ao voltar para a janela e ao salvar o `mairu.json`. */
  sync(onProgress?: (progress: SyncProgress) => void): Promise<SyncResult>
  /** Descarta tudo e lê o vault inteiro de novo. */
  rebuild(onProgress?: (progress: SyncProgress) => void): Promise<SyncResult>
  items<K extends ItemKind>(kind: K): StoredItemOf<K>[]
  /** `null` se não existe ou se o id está repetido. */
  item(id: string): StoredItem | null
  /** Os cards de um deck, sem ler os outros. */
  cardsOf(deckPath: string): StoredItemOf<'card'>[]
  /** Os grifos e post-its de uma história. */
  notesOf(storyPath: string): StoredItemOf<'note'>[]
  /** As traduções de uma história. `null` se ela não tem nenhuma. */
  translationOf(storyPath: string): StoredItemOf<'translation'> | null
  /** Quantos cards há em cada deck, pelo caminho do deck. Os vazios não aparecem. */
  cardCounts(): Map<string, number>
  /** Se algum card, história ou parte usa o áudio. */
  usesAudio(path: string): boolean
  /** Todos os cards, como `buildDailyQueue` precisa. */
  cards(): IndexedCard[]
  scheduleOf(cardId: string): Schedule | null
  /**
   * As revisões válidas dos dias de estudo do período, também de cards excluídos. Podem vir outras, dos
   * mesmos meses: confira o dia de cada uma.
   */
  reviewsWithin(period: Period): ReviewEvent[]
  /** Os eventos válidos de uma história, do mais antigo ao mais novo. */
  storyEvents(storyId: string): StoryHistoryEvent[]
  /** O mesmo, de todas as histórias de uma vez, também das excluídas. */
  allStoryEvents(): Map<string, StoryHistoryEvent[]>
  /**
   * Os itens com todas as palavras, até `limit` de cada tipo. `except` é o arquivo de uma história, que
   * fica de fora com as notas dela. Itens com id repetido não aparecem.
   */
  search(query: SearchQuery, options: { limit: number; except: string | null }): SearchMatches
  problems(): VaultProblem[]
  /** Um item que `VaultFilesPort` acabou de salvar. */
  saveItem(item: StoredItem): Promise<void>
  /** Um item que `VaultFilesPort` acabou de tirar de `from`. Ele nunca aparece repetido nem some no meio. */
  moveItem(from: string, item: StoredItem): Promise<void>
  /** Arquivos que `VaultFilesPort` acabou de excluir. O histórico deles continua guardado. */
  removeItems(paths: readonly string[]): Promise<void>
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

export interface BackupProgress {
  done: number
  total: number
}

/** As cópias de um vault, guardadas nesta máquina e fora dele (RN-87). */
export interface BackupsPort {
  /** Só as completas. */
  list(): Promise<Backup[]>
  /** Copia os textos e o histórico. Só conta como cópia depois de `complete`. */
  copy(backup: Backup, onProgress?: (progress: BackupProgress) => void): Promise<void>
  /** Garante que o que `copy` fez está no disco. Demora de propósito: não faça ninguém esperar por isto. */
  complete(backup: Backup): Promise<void>
  remove(backup: Backup): Promise<void>
}

/** Os vaults recentes, guardados nesta máquina e fora dos vaults. O primeiro é o último usado. */
export interface RecentVaultsPort {
  list(): Promise<RecentVault[]>
  /** Põe no topo da lista. */
  add(vault: RecentVault): Promise<void>
  /** Não toca na pasta do vault (RN-53). */
  remove(path: string): Promise<void>
}

/** As preferências do app, guardadas nesta máquina e fora dos vaults. */
export interface PreferencesPort {
  /** Sem uma escolha válida, o tema padrão. */
  readTheme(): Promise<Theme>
  /** Preserva as outras preferências. */
  saveTheme(theme: Theme): Promise<void>
  /** Sem uma escolha válida, o idioma do sistema. */
  readLanguage(): Promise<LanguageChoice>
  /** Preserva as outras preferências. */
  saveLanguage(language: LanguageChoice): Promise<void>
}

/** A aparência das janelas abertas. */
export interface ThemeDisplayPort {
  apply(theme: Theme): void
}

/** O idioma das janelas abertas e das janelas do sistema. */
export interface LanguageDisplayPort {
  apply(language: LanguageChoice): void
}

export interface ReadingSettings {
  /** Do texto das histórias, em px. */
  fontSize: number
  /** Se a coluna de notas aparece ao lado do texto. */
  notesVisible: boolean
}

/** As escolhas de leitura, guardadas nesta máquina e fora dos vaults. */
export interface ReadingSettingsPort {
  read(): Promise<ReadingSettings>
  /** Uma mudança por vez, na ordem dos pedidos. Devolve o que ficou guardado. */
  update(change: (settings: ReadingSettings) => ReadingSettings): Promise<ReadingSettings>
}
