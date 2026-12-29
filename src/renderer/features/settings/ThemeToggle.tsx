import { Moon, Sun } from 'lucide-react'
import { IconButton } from '../../components/IconButton'
import { chooseTheme, useTheme } from './theme-store'

/** Troca para o oposto do que está na tela (RF-42). */
export function ThemeToggle() {
  const dark = useTheme((state) => state.dark)
  return (
    <IconButton
      icon={dark ? Sun : Moon}
      label={dark ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'}
      onClick={() => void chooseTheme(dark ? 'light' : 'dark')}
    />
  )
}
