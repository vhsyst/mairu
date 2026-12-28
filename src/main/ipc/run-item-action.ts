import type { OpenVault, VaultActionDeps } from '../open-vault'

/** Executa uma ação que salva ou exclui um item do vault aberto. */
export async function runItemAction<T extends { status: string }>(
  vaults: OpenVault,
  action: (deps: VaultActionDeps) => Promise<T>,
): Promise<T> {
  const outcome = await vaults.run(action)
  // A tela ainda mostra a versão antiga do que mudou por fora.
  if (outcome.status === 'changed-outside') void vaults.refresh()
  return outcome
}
