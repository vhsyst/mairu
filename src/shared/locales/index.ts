import type { Language } from '../ipc'
import { en } from './en'
import { es } from './es'
import { ja } from './ja'
import { ptBR, type Texts } from './pt-BR'

export type { Texts }

const TEXTS: Record<Language, Texts> = { 'pt-BR': ptBR, en, es, ja }

/** Todos os textos do app em um idioma (RN-57). */
export function textsOf(language: Language): Texts {
  return TEXTS[language]
}
