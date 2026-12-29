import { AlertMessage } from '../../components/AlertMessage'
import { useTheme } from './theme-store'

/** O tema trocou, mas voltaria ao anterior na próxima abertura. */
export function ThemeAlert() {
  const failed = useTheme((state) => state.failed)
  return (
    <AlertMessage>
      {failed && 'O tema mudou, mas a escolha não foi salva. Confira o espaço em disco e escolha de novo.'}
    </AlertMessage>
  )
}
