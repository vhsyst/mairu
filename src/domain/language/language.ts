export const LANGUAGES = ['pt-BR', 'en', 'es', 'ja'] as const

/** Os idiomas da interface. Não têm relação com o idioma estudado no vault (RN-57). */
export type Language = (typeof LANGUAGES)[number]

/** `system` acompanha o idioma do computador. */
export type LanguageChoice = Language | 'system'

export const DEFAULT_LANGUAGE: LanguageChoice = 'system'

export function isLanguageChoice(value: unknown): value is LanguageChoice {
  return value === 'system' || LANGUAGES.some((language) => language === value)
}

/**
 * O idioma da tela. `system` recebe os idiomas do computador, o preferido primeiro, e vale o primeiro que
 * o app tiver, em qualquer região: `pt-PT` usa o português do Brasil. Sem nenhum, inglês.
 */
export function resolveLanguage(choice: LanguageChoice, system: readonly string[]): Language {
  if (choice !== 'system') return choice
  for (const locale of system) {
    const found = LANGUAGES.find((language) => baseOf(language) === baseOf(locale))
    if (found) return found
  }
  return 'en'
}

/** `pt-BR`, `pt_BR` e `PT` viram `pt`. */
function baseOf(locale: string): string {
  return locale.toLowerCase().split(/[-_.]/, 1)[0] ?? ''
}
