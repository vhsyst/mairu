import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE, explainFailure } from '../vaults/outcome'
import type { SaveNoteOutcome } from './outcome'

/** Muda só o texto. Em um grifo, o texto vazio tira a nota e mantém o grifo (RN-30). Um post-it não fica vazio. */
export async function editNote(
  deps: { files: Pick<VaultFilesPort, 'save'>; index: Pick<VaultIndexPort, 'item' | 'saveItem'> },
  input: { id: string; revision: string; text: string },
): Promise<SaveNoteOutcome> {
  const note = findItem(deps.index, 'note', input.id)
  if (note?.revision !== input.revision) return CHANGED_OUTSIDE
  if (note.value.type === 'sticky' && !input.text.trim()) return { status: 'refused', reason: 'empty-note' }
  const result = await deps.files.save(note, { kind: 'note', value: { ...note.value, text: input.text } })
  if (result.status !== 'saved') return explainFailure(result)
  await deps.index.saveItem(result.stored)
  return { status: 'saved', id: input.id }
}
