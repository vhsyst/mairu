import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { explainFailure } from '../vaults/outcome'
import { checkSession, type CheckSessionDeps, type SaveSessionOutcome, type SessionInput } from './session-input'

/** Registra uma sessão de MAR. O mesmo conteúdo pode ser registrado de novo (RN-40). */
export async function createSession(
  deps: CheckSessionDeps & {
    files: Pick<VaultFilesPort, 'create'>
    index: Pick<VaultIndexPort, 'saveItem'>
    newId: () => string
  },
  input: SessionInput,
): Promise<SaveSessionOutcome> {
  const checked = checkSession(deps, input)
  if (checked.status === 'refused') return checked
  const value = { id: deps.newId(), ...checked.session }
  const result = await deps.files.create({ kind: 'listening', value })
  if (result.status !== 'saved') return explainFailure(result)
  await deps.index.saveItem(result.stored)
  return { status: 'saved', id: value.id }
}
