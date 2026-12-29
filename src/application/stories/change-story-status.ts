import type { StoryEvent } from '../../domain/history/history-event'
import type { StoryStatus } from '../../domain/stories/progress'
import { CHANGED_OUTSIDE } from '../vaults/outcome'
import {
  findSeenStory,
  recordStoryEvent,
  type SeenStory,
  type StoryEventDeps,
  type StudyStoryOutcome,
} from './story-event'

export type StoryStatusChange = 'start' | 'finish' | 'reopen' | 'reread'

/** Em que estado a história precisa estar, e o evento que cada mudança grava. */
const CHANGES: Record<StoryStatusChange, { from: StoryStatus; event: StoryEvent['type'] }> = {
  start: { from: 'new', event: 'story_started' },
  finish: { from: 'reading', event: 'story_finished' },
  reopen: { from: 'finished', event: 'story_reopened' },
  reread: { from: 'finished', event: 'story_reread' },
}

/** Começar, concluir, reabrir e reler (RN-03 a RN-05). A tela confirma antes de concluir sem ler tudo. */
export async function changeStoryStatus(
  deps: StoryEventDeps,
  input: SeenStory & { change: StoryStatusChange },
): Promise<StudyStoryOutcome> {
  const seen = findSeenStory(deps.index, input)
  const { from, event } = CHANGES[input.change]
  if (seen?.progress.status !== from) return CHANGED_OUTSIDE
  return recordStoryEvent(deps, { type: event, story: input.id })
}
