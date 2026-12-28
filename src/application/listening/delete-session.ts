import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { blockedBy, CHANGED_OUTSIDE, type DeleteOutcome } from '../vaults/outcome'

export async function deleteSession(
  deps: { files: Pick<VaultFilesPort, 'removeListening'>; index: Pick<VaultIndexPort, 'item' | 'removeItems'> },
  input: { id: string; revision: string },
): Promise<DeleteOutcome> {
  const session = findItem(deps.index, 'listening', input.id)
  if (session?.revision !== input.revision) return CHANGED_OUTSIDE
  const result = await deps.files.removeListening(session)
  if (result.status === 'problem') return blockedBy(result.problem)
  if (result.status !== 'removed') return result
  await deps.index.removeItems([session.path])
  return { status: 'deleted' }
}
