import { AlertMessage } from '../../components/AlertMessage'
import { useVaults } from '../vaults/vaults-store'

/** A cópia falhou, mas o vault funciona normalmente (RN-87). */
export function BackupAlert() {
  const failure = useVaults(({ state }) => state?.backup?.failure ?? null)
  return (
    <AlertMessage>
      {failure !== null &&
        `A cópia de segurança não foi feita. O vault e as cópias anteriores continuam como estavam, e o app tenta de novo na próxima vez que abrir este vault. Motivo: ${failure}`}
    </AlertMessage>
  )
}
