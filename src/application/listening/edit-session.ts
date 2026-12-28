import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { CHANGED_OUTSIDE, explainFailure } from '../vaults/outcome'
import { checkSession, type CheckSessionDeps, type SaveSessionOutcome, type SessionInput } from './session-input'

/** O arquivo não muda de nome com a data: vale o campo `date`. */
export async function editSession(
  deps: CheckSessionDeps & {
    files: Pick<VaultFilesPort, 'save'>
    index: Pick<VaultIndexPort, 'item' | 'saveItem'>
  },
  { id, revision, ...input }: SessionInput & { id: string; revision: string },
): Promise<SaveSessionOutcome> {
  const checked = checkSession(deps, input)
  if (checked.status === 'refused') return checked
  const stored = findItem(deps.index, 'listening', id)
  if (stored?.revision !== revision) return CHANGED_OUTSIDE
  const result = await deps.files.save(stored, { kind: 'listening', value: { id, ...checked.session } })
  if (result.status !== 'saved') return explainFailure(result)
  await deps.index.saveItem(result.stored)
  return { status: 'saved', id }
}
