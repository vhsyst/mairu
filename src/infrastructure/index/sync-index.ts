import { mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { FSRSVersion } from 'ts-fsrs'
import type { SyncProgress, SyncResult } from '../../application/ports'
import type { HistoryEvent, Rating } from '../../domain/history/history-event'
import { createScheduler, type ReviewScheduler } from '../../domain/review/schedule'
import type { ReviewSettings } from '../../domain/vaults/vault'
import { readHistoryFile } from '../vault/history-files'
import { inParallel } from '../vault/in-parallel'
import { listHistoryFiles, listItemFiles } from '../vault/list-files'
import { VaultFileError } from '../vault/vault-file-error'
import { VaultFiles } from '../vault/vault-files'
import { isHistoryPath, VAULT_FILE } from '../vault/vault-paths'
import { type FileContent, type FileStamp, IndexDatabase, isDamagedIndex } from './index-database'

/** Dentro deste prazo, outra mudança poderia deixar o arquivo com a mesma data. O FAT só marca de 2 em 2 s. */
const RECENT_MS = 2000
const PROGRESS_STEP = 500

export interface SyncRequest {
  root: string
  indexPath: string
  /** Descarta o índice e lê tudo de novo. */
  rebuild: boolean
}

/** `damaged`: o arquivo do índice precisa ser apagado antes de tentar de novo. */
export type SyncOutcome = SyncResult | { status: 'damaged' }

/** Deixa o índice igual ao vault, lendo só o que mudou. Se falhar, o índice anterior continua inteiro. */
export async function syncIndex(
  { root, indexPath, rebuild }: SyncRequest,
  onProgress: (progress: SyncProgress) => void = () => {},
): Promise<SyncOutcome> {
  const files = new VaultFiles(root)
  const vault = await files.readVault()
  if (vault.status === 'problem') return vault
  const { id, review } = vault.vault.value
  const scheduler = await createCheckedScheduler(review)
  if (!scheduler) return invalidWeights()

  let database: IndexDatabase | null = null
  try {
    mkdirSync(dirname(indexPath), { recursive: true })
    database = new IndexDatabase(indexPath)
    const db = database
    const isNew = rebuild || !db.isCurrent() || db.getMeta('vault') !== id
    const settings = settingsKey(review)
    const scheduleAll = isNew || db.getMeta('settings') !== settings

    const [items, history] = [await listItemFiles(root), await listHistoryFiles(root)]
    const known = isNew ? new Map<string, FileStamp>() : db.files()
    const changed: { path: string; stamp: FileStamp }[] = []
    for (const path of [...items.paths, ...history.paths]) {
      // A data vem antes da leitura: se o arquivo mudar no meio, a próxima atualização percebe.
      const stamp = stampOf(join(root, path))
      const previous = known.get(path)
      known.delete(path)
      if (!previous || stamp.mtime === null || previous.size !== stamp.size || previous.mtime !== stamp.mtime)
        changed.push({ path, stamp })
    }

    let read = 0
    const contents = await inParallel(changed, async ({ path, stamp }) => {
      const content = await readContent(files, root, path)
      if (++read % PROGRESS_STEP === 0) onProgress({ phase: 'reading', done: read, total: changed.length })
      return { path, stamp: isTemporary(content) ? { ...stamp, mtime: null } : stamp, content }
    })

    const scheduledCards = db.transaction(() => {
      const events: HistoryEvent[] = []
      const track = (changes: HistoryEvent[]) => {
        if (!scheduleAll) for (const event of changes) events.push(event)
      }
      if (isNew) db.refill(contents)
      else {
        for (const path of known.keys()) track(db.removeFile(path))
        for (const { path, stamp, content } of contents) track(db.replaceFile(path, stamp, content))
      }
      db.replaceFolderProblems([...items.problems, ...history.problems])
      db.setMeta('vault', id)
      db.setMeta('settings', settings)

      return db.updateSchedules(scheduleAll ? null : db.cardsAffectedBy(events), scheduler, (done, total) => {
        if (done % PROGRESS_STEP === 0) onProgress({ phase: 'scheduling', done, total })
      })
    })
    return { status: 'ready', vault: vault.vault, changedFiles: changed.length + known.size, scheduledCards }
  } catch (error) {
    if (isDamagedIndex(error)) return { status: 'damaged' }
    if (error instanceof ScheduleError) return invalidWeights()
    throw error
  } finally {
    database?.close()
  }
}

/** Se um destes mudar, todos os vencimentos mudam. O limite de cards novos não entra na conta. */
function settingsKey({ fsrs, retention, dayStart, weights }: ReviewSettings): string {
  return JSON.stringify([FSRSVersion, fsrs, retention, dayStart, weights])
}

function stampOf(file: string): FileStamp {
  const stats = statSync(file, { throwIfNoEntry: false })
  // Sem `stats`, o arquivo sumiu depois da listagem, e a leitura dirá isso.
  if (!stats) return { size: 0, mtime: null }
  const isRecent = Math.abs(Date.now() - stats.mtimeMs) < RECENT_MS
  return { size: stats.size, mtime: isRecent ? null : stats.mtimeMs }
}

async function readContent(files: VaultFiles, root: string, path: string): Promise<FileContent> {
  if (isHistoryPath(path)) return { type: 'history', ...(await readHistoryFile(root, path)) }
  const result = await files.read(path)
  return result.status === 'ready' ? { type: 'item', item: result.item } : { type: 'problem', problem: result.problem }
}

/** O arquivo está preso ou sumiu: pode voltar a ser legível sem que a data dele mude. */
function isTemporary(content: FileContent): boolean {
  const problems = content.type === 'history' ? content.problems : content.type === 'problem' ? [content.problem] : []
  return problems.some(({ reason }) => reason === 'unreadable' || reason === 'missing')
}

class ScheduleError extends Error {}

const invalidWeights = (): SyncOutcome => ({
  status: 'problem',
  problem: new VaultFileError('invalid-field', 'review.weights').toProblem(VAULT_FILE),
})

/**
 * Pesos na quantidade certa, mas absurdos, só falham ao calcular. `null` se eles não servem nem para
 * um card de teste; os que falham só com o histórico real lançam `ScheduleError`.
 */
export async function createCheckedScheduler(settings: ReviewSettings): Promise<ReviewScheduler | null> {
  if (settings.weights === null) return createScheduler(settings)
  try {
    const scheduler = await createScheduler(settings)
    for (const rating of [1, 2, 3, 4] as Rating[]) {
      const at = ['2026-01-01T12:00:00Z', '2026-01-02T12:00:00Z', '2026-02-01T12:00:00Z']
      scheduler.scheduleOf(at.map((at, index) => ({ id: String(index), type: 'review', card: '', rating, at })))
    }
    return {
      scheduleOf(reviews) {
        try {
          return scheduler.scheduleOf(reviews)
        } catch (cause) {
          throw new ScheduleError('The FSRS weights cannot be used', { cause })
        }
      },
    }
  } catch {
    return null
  }
}
