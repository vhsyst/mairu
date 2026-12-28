import { DEFAULT_REVIEW_SETTINGS } from '../../domain/vaults/vault'
import type { VaultFilesPort, VaultFolderPort } from '../ports'

export type CreateVaultResult =
  | { status: 'created' }
  | { status: 'refused'; reason: 'empty-name' | 'folder-missing' | 'folder-occupied' | 'already-a-vault' }

/** Transforma a pasta escolhida em um vault, com a configuração padrão. Não o abre. */
export async function createVault(
  deps: { files: Pick<VaultFilesPort, 'createVault'>; folder: VaultFolderPort; newId: () => string },
  input: { name: string },
): Promise<CreateVaultResult> {
  const name = input.name.trim()
  if (name === '') return { status: 'refused', reason: 'empty-name' }

  const state = await deps.folder.state()
  if (state === 'missing') return { status: 'refused', reason: 'folder-missing' }
  if (state === 'vault') return { status: 'refused', reason: 'already-a-vault' }
  if (state === 'occupied') return { status: 'refused', reason: 'folder-occupied' }

  const result = await deps.files.createVault({ id: deps.newId(), name, review: { ...DEFAULT_REVIEW_SETTINGS } })
  if (result.status === 'saved') return { status: 'created' }
  // Um mairu.json apareceu depois da conferência acima.
  if (result.status === 'changed-outside') return { status: 'refused', reason: 'already-a-vault' }
  throw new Error(`The new vault was not saved: ${result.problem.reason}`)
}
