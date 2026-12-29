export const THEMES = ['light', 'dark', 'system'] as const

/** `system` acompanha o tema do computador. */
export type Theme = (typeof THEMES)[number]

export const DEFAULT_THEME: Theme = 'system'

export function isTheme(value: unknown): value is Theme {
  return THEMES.some((theme) => theme === value)
}
