import { splitText } from './split-text'

/** Uma parte do editor e o que acontece com a tradução dela ao colar um texto inteiro. */
export interface TranslationMatch {
  /** `null` se sobrou tradução: não há parte nesta posição. */
  text: string | null
  /** `null` se faltou tradução para esta parte, que continua com a que tinha. */
  translation: string | null
  /** Se a tradução nova entra no lugar de uma diferente. */
  replaces: boolean
}

/** Põe cada trecho do texto colado ao lado de uma parte, na ordem. */
export function matchTranslations(
  parts: readonly { text: string; translation: string }[],
  pasted: string,
): TranslationMatch[] {
  const translations = splitText(pasted)
  return Array.from({ length: Math.max(parts.length, translations.length) }, (_, index) => {
    const part = parts[index]
    const translation = translations[index] ?? null
    const previous = part?.translation.trim() ?? ''
    return { text: part?.text ?? null, translation, replaces: translation !== null && previous !== '' && previous !== translation }
  })
}
