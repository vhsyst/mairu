import type { VaultProgress } from '../../../shared/ipc'
import type { Texts } from '../../components/language-store'

export function describeProgress({ vaults }: Texts, progress: VaultProgress | null): string {
  if (!progress) return vaults.checking
  return vaults.progress(vaults.phases[progress.phase], progress.done, progress.total)
}
