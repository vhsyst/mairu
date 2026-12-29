import type { VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'

/**
 * As histórias a gravar no deck, sem repetir (RN-11). Um id que já estava nele fica mesmo sem a história
 * existir, porque ela pode chegar em um `git pull`. Um id novo só entra se ela existir.
 */
export function linkedStories(
  index: Pick<VaultIndexPort, 'item'>,
  chosen: readonly string[],
  current: readonly string[] = [],
): string[] {
  return [...new Set(chosen)].filter((id) => current.includes(id) || findItem(index, 'story', id) !== null)
}
