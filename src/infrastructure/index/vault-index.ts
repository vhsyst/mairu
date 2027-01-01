import { rmSync } from 'node:fs'
import type {
  IndexedCard,
  ItemKind,
  SearchMatches,
  StoredItem,
  StoredItemOf,
  SyncProgress,
  SyncResult,
  VaultIndexPort,
  VaultProblem,
} from '../../application/ports'
import type { HistoryEvent, ReviewEvent, StoryHistoryEvent } from '../../domain/history/history-event'
import type { Period } from '../../domain/review/period'
import type { ReviewScheduler, Schedule } from '../../domain/review/schedule'
import type { SearchQuery } from '../../domain/search/search-query'
import { createWriteQueue } from '../vault/write-queue'
import { IndexDatabase } from './index-database'
import { createCheckedScheduler, type SyncOutcome, type SyncRequest } from './sync-index'

export type RunSync = (request: SyncRequest, onProgress: (progress: SyncProgress) => void) => Promise<SyncOutcome>

/** O índice de um vault. `runSync` atualiza o arquivo, no app em um worker; as consultas são daqui. */
export class VaultIndex implements VaultIndexPort {
  readonly #root: string
  readonly #indexPath: string
  readonly #runSync: RunSync
  /** Uma atualização e uma gravação nunca rodam juntas. */
  readonly #inOrder = createWriteQueue()
  #open: { db: IndexDatabase; scheduler: ReviewScheduler } | null = null
  #waiting: Promise<SyncResult> | null = null

  constructor(root: string, indexPath: string, runSync: RunSync) {
    this.#root = root
    this.#indexPath = indexPath
    this.#runSync = runSync
  }

  sync(onProgress?: (progress: SyncProgress) => void): Promise<SyncResult> {
    // Uma atualização que ainda não começou já verá tudo o que mudou até agora.
    this.#waiting ??= this.#inOrder(() => {
      this.#waiting = null
      return this.#update(false, onProgress)
    })
    return this.#waiting
  }

  rebuild(onProgress?: (progress: SyncProgress) => void): Promise<SyncResult> {
    return this.#inOrder(() => this.#update(true, onProgress))
  }

  items<K extends ItemKind>(kind: K): StoredItemOf<K>[] {
    return this.#ready().db.items(kind) as StoredItemOf<K>[]
  }

  item(id: string): StoredItem | null {
    return this.#ready().db.item(id)
  }

  cardsOf(deckPath: string): StoredItemOf<'card'>[] {
    return this.#ready().db.cardsOf(deckPath) as StoredItemOf<'card'>[]
  }

  notesOf(storyPath: string): StoredItemOf<'note'>[] {
    return this.#ready().db.notesOf(storyPath) as StoredItemOf<'note'>[]
  }

  translationOf(storyPath: string): StoredItemOf<'translation'> | null {
    return this.#ready().db.translationOf(storyPath) as StoredItemOf<'translation'> | null
  }

  cardCounts(): Map<string, number> {
    return this.#ready().db.cardCounts()
  }

  usesAudio(path: string): boolean {
    return this.#ready().db.usesAudio(path)
  }

  cards(): IndexedCard[] {
    return this.#ready().db.cards()
  }

  scheduleOf(cardId: string): Schedule | null {
    return this.#ready().db.scheduleOf(cardId)
  }

  reviewsWithin(period: Period): ReviewEvent[] {
    return this.#ready().db.reviewsWithin(period)
  }

  storyEvents(storyId: string): StoryHistoryEvent[] {
    return this.#ready().db.storyEvents(storyId)
  }

  allStoryEvents(): Map<string, StoryHistoryEvent[]> {
    return this.#ready().db.allStoryEvents()
  }

  search(query: SearchQuery, options: { limit: number; except: string | null }): SearchMatches {
    return this.#ready().db.search(query, options)
  }

  problems(): VaultProblem[] {
    return this.#ready().db.problems()
  }

  saveItem(item: StoredItem): Promise<void> {
    return this.#inOrder(async () => {
      const { db } = this.#ready()
      db.transaction(() => db.replaceFile(item.path, { size: 0, mtime: null }, { type: 'item', item }))
    })
  }

  moveItem(from: string, item: StoredItem): Promise<void> {
    return this.#inOrder(async () => {
      const { db } = this.#ready()
      db.transaction(() => {
        db.removeFile(from)
        db.replaceFile(item.path, { size: 0, mtime: null }, { type: 'item', item })
      })
    })
  }

  removeItems(paths: readonly string[]): Promise<void> {
    return this.#inOrder(async () => {
      const { db } = this.#ready()
      db.transaction(() => {
        for (const path of paths) db.removeFile(path)
      })
    })
  }

  addEvent(path: string, event: HistoryEvent): Promise<void> {
    return this.#inOrder(async () => {
      const { db, scheduler } = this.#ready()
      db.transaction(() => {
        db.addEvent(path, event)
        db.updateSchedules(db.cardsAffectedBy([event]), scheduler)
      })
    })
  }

  close(): Promise<void> {
    return this.#inOrder(async () => this.#release())
  }

  async #update(rebuild: boolean, onProgress: (progress: SyncProgress) => void = () => {}): Promise<SyncResult> {
    const request = { root: this.#root, indexPath: this.#indexPath, rebuild }
    let outcome = await this.#runSync(request, onProgress)
    if (outcome.status === 'damaged') {
      // O Windows não apaga um arquivo aberto.
      this.#release()
      for (const suffix of ['', '-wal', '-shm']) rmSync(this.#indexPath + suffix, { force: true })
      outcome = await this.#runSync(request, onProgress)
      if (outcome.status === 'damaged') throw new Error(`The new index is damaged: ${this.#indexPath}`)
    }
    if (outcome.status === 'problem') {
      // Sem um mairu.json válido, o vault deixa de estar aberto (RN-54).
      this.#release()
      return outcome
    }
    const scheduler = await createCheckedScheduler(outcome.vault.value.review)
    if (!scheduler) throw new Error('The scheduler was valid during the sync')
    this.#open = { db: this.#open?.db ?? new IndexDatabase(this.#indexPath), scheduler }
    return outcome
  }

  #ready() {
    if (!this.#open) throw new Error('The index is not open: call sync first')
    return this.#open
  }

  #release(): void {
    this.#open?.db.close()
    this.#open = null
  }
}
