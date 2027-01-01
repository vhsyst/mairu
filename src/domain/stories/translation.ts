/** A tradução de uma parte, escrita pelo usuário (RN-64). */
export interface TranslatedPart {
  /** O id da parte na história. */
  part: string
  text: string
}

/** As traduções de uma história, em um arquivo ao lado do dela. */
export interface StoryTranslation {
  /** Sai do id da história, e não está no arquivo. */
  id: string
  story: string
  /** Podem sobrar traduções de partes que não existem mais. */
  parts: TranslatedPart[]
}

/** Diferente do id de qualquer outro item, que só tem letras e números. */
export const translationIdOf = (story: string) => `${story}-translation`

interface Part {
  id: string | null
}

/**
 * As traduções a gravar, na ordem das partes. A de uma parte excluída sai junto (RN-67), e a de uma que já
 * não estava na história continua no fim. `null` se nada mudou.
 */
export function updateTranslations(
  stored: readonly TranslatedPart[],
  before: readonly Part[],
  after: readonly (Part & { translation: string })[],
): TranslatedPart[] | null {
  const inStory = new Set([...before, ...after].map(({ id }) => id))
  const next = [
    ...after.flatMap(({ id, translation }) => (id !== null && translation.trim() ? [{ part: id, text: translation.trim() }] : [])),
    ...stored.filter(({ part, text }) => !inStory.has(part) && text !== ''),
  ]
  const current = new Map(stored.filter(({ text }) => text !== '').map(({ part, text }) => [part, text]))
  const same = next.length === current.size && next.every(({ part, text }) => current.get(part) === text)
  return same ? null : next
}
