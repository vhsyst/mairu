import {
  DEFAULT_LANGUAGE,
  isLanguageChoice,
  type Language,
  type LanguageChoice,
  resolveLanguage,
} from '../../domain/language/language'
import type { LanguageDisplayPort, PreferencesPort } from '../ports'

/** A escolha guardada. Preferências que não podem ser lidas não impedem o app de abrir (RN-57). */
export async function loadLanguage(preferences: Pick<PreferencesPort, 'readLanguage'>): Promise<LanguageChoice> {
  return preferences.readLanguage().catch(() => DEFAULT_LANGUAGE)
}

/** O idioma da tela. `system` são os idiomas do computador, o preferido primeiro. */
export function languageInUse(choice: LanguageChoice, system: readonly string[]): Language {
  return resolveLanguage(choice, system)
}

/** Aplica antes de gravar, para a troca ser imediata. Devolve `false` se a escolha não ficou guardada (RN-57). */
export async function changeLanguage(
  language: unknown,
  display: LanguageDisplayPort,
  preferences: Pick<PreferencesPort, 'saveLanguage'>,
): Promise<boolean> {
  if (!isLanguageChoice(language)) throw new Error('Idioma inválido')
  display.apply(language)
  try {
    await preferences.saveLanguage(language)
    return true
  } catch {
    return false
  }
}
