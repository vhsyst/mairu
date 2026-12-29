import {
  createHighlightAnchor,
  locateHighlight,
  rangesOverlap,
  type TextRange,
  trimRange,
} from '../../domain/notes/highlight-anchor'
import type { HighlightNote } from '../../domain/notes/note'
import { formatDateTime } from '../../domain/vaults/date-time'
import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { ensurePartIds } from '../stories/ensure-part-ids'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE, explainFailure } from '../vaults/outcome'
import type { SaveNoteOutcome } from './outcome'

/** Grifa um trecho de uma parte, com ou sem nota (RF-16, RF-17). `text` é o texto renderizado dela. */
export async function createHighlight(
  deps: {
    files: Pick<VaultFilesPort, 'create' | 'save'>
    index: Pick<VaultIndexPort, 'item' | 'notesOf' | 'saveItem'>
    now: () => Date
    newId: () => string
  },
  input: { storyId: string; revision: string; position: number; text: string; range: TextRange; note: string },
): Promise<SaveNoteOutcome> {
  const { text } = input
  const story = findItem(deps.index, 'story', input.storyId)
  const seenPart = story?.value.parts[input.position]
  if (story?.revision !== input.revision || !seenPart) return CHANGED_OUTSIDE

  const range = trimRange(text, input.range)
  const anchor = createHighlightAnchor(text, input.range)
  if (!range || !anchor) return { status: 'refused', reason: 'empty-selection' }

  const overlaps = deps.index.notesOf(story.path).some(({ value: note }) => {
    if (note.type !== 'highlight' || note.part !== seenPart.id) return false
    const other = locateHighlight(text, note.anchor)
    return other !== null && rangesOverlap(other, range)
  })
  if (overlaps) return { status: 'refused', reason: 'overlap' }

  const saved = await ensurePartIds(deps, story)
  if (saved.status !== 'ready') return saved
  const part = saved.parts[input.position]?.id
  if (!part) throw new Error(`The part has no id: ${input.position}`)

  const now = deps.now()
  const highlight: HighlightNote = {
    id: deps.newId(),
    type: 'highlight',
    part,
    anchor,
    color: 'yellow',
    created: formatDateTime(now, -now.getTimezoneOffset()),
    text: input.note,
  }
  const result = await deps.files.create({ kind: 'note', value: highlight, parentPath: story.path })
  if (result.status !== 'saved') return explainFailure(result)
  await deps.index.saveItem(result.stored)
  return { status: 'saved', id: highlight.id }
}
