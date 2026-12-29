import { progressOf, type StoryProgress, type StoryStatus } from '../../domain/stories/progress'
import type { VaultIndexPort } from '../ports'

export interface StorySummary {
  id: string
  title: string
  status: StoryStatus
  /** Se cada parte está lida, na ordem de leitura. */
  read: boolean[]
  currentPart: number | null
}

const ORDER: Record<StoryStatus, number> = { reading: 0, new: 1, finished: 2 }

/** Em andamento, da estudada por último em diante; não iniciadas, da mais antiga; e as concluídas no fim. */
export function listStories(index: Pick<VaultIndexPort, 'items' | 'allStoryEvents'>): StorySummary[] {
  const events = index.allStoryEvents()
  return index
    .items('story')
    .map(({ value }) => {
      const progress = progressOf(value.parts, events.get(value.id) ?? [])
      return { value, progress, instant: instantOf(progress, value.created) }
    })
    .sort((a, b) => ORDER[a.progress.status] - ORDER[b.progress.status] || a.instant - b.instant)
    .map(({ value: { id, title }, progress: { status, read, currentPart } }) => ({
      id,
      title,
      status,
      read,
      currentPart,
    }))
}

/** O menor vem antes, dentro do mesmo estado. */
function instantOf({ status, finishedAt, lastStudiedAt }: StoryProgress, created: string): number {
  if (status === 'new') return Date.parse(created)
  return -Date.parse((status === 'finished' ? finishedAt.at(-1) : lastStudiedAt) ?? created)
}
