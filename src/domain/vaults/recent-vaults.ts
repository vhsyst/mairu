export interface RecentVault {
  path: string
  name: string
}

/** Identifica uma pasta: caminhos com a mesma chave são a mesma pasta. */
export type PathKey = (path: string) => string

/** Põe o vault no topo da lista, sem repetir a pasta. O primeiro é sempre o último usado (RN-46). */
export function addRecentVault(vaults: readonly RecentVault[], vault: RecentVault, keyOf: PathKey): RecentVault[] {
  return [{ path: vault.path, name: vault.name }, ...removeRecentVault(vaults, vault.path, keyOf)]
}

/** Só tira da lista: a pasta não é tocada (RN-53). */
export function removeRecentVault(vaults: readonly RecentVault[], path: string, keyOf: PathKey): RecentVault[] {
  return vaults.filter((vault) => keyOf(vault.path) !== keyOf(path))
}
