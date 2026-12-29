import type { StickyNote } from '../../domain/notes/note'
import { formatDateTime } from '../../domain/vaults/date-time'
import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE, explainFailure } from '../vaults/outcome'
import type { SaveNoteOutcome } from './outcome'

/** Cria um post-it geral da história (RF-19). */
export async function createSticky(
  deps: {
    files: Pick<VaultFilesPort, 'create'>
    index: Pick<VaultIndexPort, 'item' | 'saveItem'>
    now: () => Date
    newId: () => string
  },
  input: { storyId: string; text: string },
): Promise<SaveNoteOutcome> {
  if (!input.text.trim()) return { status: 'refused', reason: 'empty-note' }
  const story = findItem(deps.index, 'story', input.storyId)
  if (!story) return CHANGED_OUTSIDE

  const now = deps.now()
  const sticky: StickyNote = {
    id: deps.newId(),
    type: 'sticky',
    created: formatDateTime(now, -now.getTimezoneOffset()),
    text: input.text,
  }
  const result = await deps.files.create({ kind: 'note', value: sticky, parentPath: story.path })
  if (result.status !== 'saved') return explainFailure(result)
  await deps.index.saveItem(result.stored)
  return { status: 'saved', id: sticky.id }
}
