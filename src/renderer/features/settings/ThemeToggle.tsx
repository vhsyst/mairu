import { IconButton } from '../../components/IconButton'
import { DarkThemeIcon, LightThemeIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { chooseTheme, useTheme } from './theme-store'

/** Troca para o oposto do que está na tela (RF-42). */
export function ThemeToggle() {
  const t = useTexts()
  const dark = useTheme((state) => state.dark)
  return (
    <IconButton
      icon={dark ? LightThemeIcon : DarkThemeIcon}
      label={dark ? t.settings.toLight : t.settings.toDark}
      onClick={() => void chooseTheme(dark ? 'light' : 'dark')}
    />
  )
}
