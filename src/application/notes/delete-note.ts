import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { blockedBy, CHANGED_OUTSIDE, type DeleteOutcome } from '../vaults/outcome'

/** Manda para a lixeira do sistema um post-it, ou um grifo com a nota dele. */
export async function deleteNote(
  deps: { files: Pick<VaultFilesPort, 'removeNote'>; index: Pick<VaultIndexPort, 'item' | 'removeItems'> },
  input: { id: string; revision: string },
): Promise<DeleteOutcome> {
  const note = findItem(deps.index, 'note', input.id)
  if (note?.revision !== input.revision) return CHANGED_OUTSIDE
  const result = await deps.files.removeNote(note)
  if (result.status === 'problem') return blockedBy(result.problem)
  if (result.status !== 'removed') return result
  await deps.index.removeItems([note.path])
  return { status: 'deleted' }
}
