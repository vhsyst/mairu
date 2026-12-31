import { AlertMessage } from '../../components/AlertMessage'
import { useTexts } from '../../components/language-store'
import { useVaults } from '../vaults/vaults-store'

/** A cópia falhou, mas o vault funciona normalmente (RN-87). */
export function BackupAlert() {
  const t = useTexts()
  const failure = useVaults(({ state }) => state?.backup?.failure ?? null)
  return (
    <AlertMessage>
      {failure !== null && t.backups.failed(failure)}
    </AlertMessage>
  )
}
