import { progressOf, type StoryProgress, type StoryStatus } from '../../domain/stories/progress'
import type { StoryCandidate } from '../../domain/stories/recommendation'
import type { VaultIndexPort } from '../ports'

export interface StorySummary {
  id: string
  title: string
  status: StoryStatus
  /** Se cada parte está lida, na ordem de leitura. */
  read: boolean[]
  currentPart: number | null
}

export type StoriesIndex = Pick<VaultIndexPort, 'items' | 'allStoryEvents'>
export type StudiedStory = StoryCandidate & { title: string }

const ORDER: Record<StoryStatus, number> = { reading: 0, new: 1, finished: 2 }

export function listStories(index: StoriesIndex): StorySummary[] {
  return studiedStories(index).map(summaryOf)
}

/** Em andamento, da estudada por último em diante; não iniciadas, da mais antiga; e as concluídas no fim. */
export function studiedStories(index: StoriesIndex): StudiedStory[] {
  const events = index.allStoryEvents()
  return index
    .items('story')
    .map(({ value: { id, title, created, parts } }) => {
      const progress = progressOf(parts, events.get(id) ?? [])
      return { story: { id, title, created, progress }, instant: instantOf(progress, created) }
    })
    .sort((a, b) => ORDER[a.story.progress.status] - ORDER[b.story.progress.status] || a.instant - b.instant)
    .map(({ story }) => story)
}

export function summaryOf({ id, title, progress: { status, read, currentPart } }: StudiedStory): StorySummary {
  return { id, title, status, read, currentPart }
}

/** O menor vem antes, dentro do mesmo estado. */
function instantOf({ status, finishedAt, lastStudiedAt }: StoryProgress, created: string): number {
  if (status === 'new') return Date.parse(created)
  return -Date.parse((status === 'finished' ? finishedAt.at(-1) : lastStudiedAt) ?? created)
}
