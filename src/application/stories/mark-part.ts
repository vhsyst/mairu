import type { StoryPart } from '../../domain/stories/story'
import type { StoredItemOf, VaultFilesPort, VaultIndexPort } from '../ports'
import { type Blocked, blockedBy, CHANGED_OUTSIDE } from '../vaults/outcome'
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

/** Em um arquivo feito à mão, uma parte pode não ter id. O evento precisa dele já gravado. */
async function ensurePartIds(
  { files, index, newId }: MarkPartDeps,
  story: StoredItemOf<'story'>,
): Promise<{ status: 'ready'; parts: StoryPart[] } | Blocked> {
  const { parts } = story.value
  if (parts.every(({ id }) => id !== null)) return { status: 'ready', parts }

  // Os ids vão prontos: sem nenhuma mudança, `save` não regrava o arquivo.
  const withIds = parts.map((part) => ({ ...part, id: part.id ?? newId() }))
  const result = await files.save(story, { kind: 'story', value: { ...story.value, parts: withIds } })
  if (result.status === 'changed-outside') return CHANGED_OUTSIDE
  if (result.status !== 'saved') return blockedBy(result.problem)
  await index.saveItem(result.stored)
  return { status: 'ready', parts: withIds }
}
