import type { StoryHistoryEvent } from '../../domain/history/history-event'
import { progressOf, type StoryProgress } from '../../domain/stories/progress'
import { formatDateTime } from '../../domain/vaults/date-time'
import { recordEvent, type RecordEventDeps } from '../history/record-event'
import type { StoredItemOf, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import type { Blocked } from '../vaults/outcome'

/** A história como a tela a mostrou. */
export interface SeenStory {
  id: string
  revision: string
  progressVersion: string
}

export type StudyStoryOutcome = { status: 'saved' } | Blocked

export interface StoryEventDeps extends RecordEventDeps {
  index: RecordEventDeps['index'] & Pick<VaultIndexPort, 'item' | 'storyEvents'>
  now: () => Date
  newId: () => string
}

/**
 * Muda a cada evento da história. A quantidade entra porque, com o relógio de outra máquina adiantado,
 * o evento novo pode não ser o último.
 */
export function progressVersionOf(events: readonly StoryHistoryEvent[]): string {
  return `${events.length}:${events.at(-1)?.id ?? ''}`
}

/**
 * `null` se algo mudou depois que a tela a leu. Assim, um clique duplo ou um `git pull` não grava um
 * evento a mais.
 */
export function findSeenStory(
  index: StoryEventDeps['index'],
  seen: SeenStory,
): { story: StoredItemOf<'story'>; progress: StoryProgress } | null {
  const story = findItem(index, 'story', seen.id)
  if (story?.revision !== seen.revision) return null
  const events = index.storyEvents(seen.id)
  if (progressVersionOf(events) !== seen.progressVersion) return null
  return { story, progress: progressOf(story.value.parts, events) }
}

type NewStoryEvent = StoryHistoryEvent extends infer E ? (E extends StoryHistoryEvent ? Omit<E, 'id' | 'at'> : never) : never

export function recordStoryEvent(deps: StoryEventDeps, event: NewStoryEvent): Promise<StudyStoryOutcome> {
  const now = deps.now()
  const at = formatDateTime(now, -now.getTimezoneOffset())
  return recordEvent(deps, { ...event, id: deps.newId(), at })
}
