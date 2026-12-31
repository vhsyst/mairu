import { AlertMessage } from '../../components/AlertMessage'
import { useTexts } from '../../components/language-store'
import { useTheme } from './theme-store'

/** O tema trocou, mas voltaria ao anterior na próxima abertura. */
export function ThemeAlert() {
  const t = useTexts()
  const failed = useTheme((state) => state.failed)
  return (
    <AlertMessage>
      {failed && t.settings.themeNotSaved}
    </AlertMessage>
  )
}
