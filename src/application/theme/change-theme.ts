import { DEFAULT_THEME, isTheme, type Theme } from '../../domain/theme/theme'
import type { PreferencesPort, ThemeDisplayPort } from '../ports'

/** O tema guardado. Preferências que não podem ser lidas não impedem o app de abrir (RF-42). */
export async function loadTheme(preferences: Pick<PreferencesPort, 'readTheme'>): Promise<Theme> {
  return preferences.readTheme().catch(() => DEFAULT_THEME)
}

/** Aplica antes de gravar, para a troca ser imediata. Devolve `false` se a escolha não ficou guardada (RF-42). */
export async function changeTheme(
  theme: unknown,
  display: ThemeDisplayPort,
  preferences: Pick<PreferencesPort, 'saveTheme'>,
): Promise<boolean> {
  if (!isTheme(theme)) throw new Error('Tema inválido')
  display.apply(theme)
  try {
    await preferences.saveTheme(theme)
    return true
  } catch {
    return false
  }
}
