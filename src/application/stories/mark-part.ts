import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { CHANGED_OUTSIDE } from '../vaults/outcome'
import { ensurePartIds } from './ensure-part-ids'
import {
  findSeenStory,
  recordStoryEvent,
  type SeenStory,
  type StoryEventDeps,
  type StudyStoryOutcome,
} from './story-event'

type MarkPartDeps = StoryEventDeps & {
  files: Pick<VaultFilesPort, 'save'>
  index: StoryEventDeps['index'] & Pick<VaultIndexPort, 'saveItem'>
}

/** Marca ou desmarca uma parte como lida (RF-11). `position` é a posição dela na história. */
export async function markPart(
  deps: MarkPartDeps,
  input: SeenStory & { position: number; read: boolean },
): Promise<StudyStoryOutcome> {
  const seen = findSeenStory(deps.index, input)
  if (!seen || seen.progress.read[input.position] !== !input.read) return CHANGED_OUTSIDE

  const saved = await ensurePartIds(deps, seen.story)
  if (saved.status !== 'ready') return saved
  const part = saved.parts[input.position]?.id
  if (!part) throw new Error(`The part has no id: ${input.position}`)
  return recordStoryEvent(deps, { type: input.read ? 'part_read' : 'part_unread', story: input.id, part })
}
