import { createHighlightAnchor, locateHighlight } from './highlight-anchor'
import type { HighlightNote, Note } from './note'

/**
 * O que gravar de um grifo depois de uma edição da história, ou `null` se o arquivo fica como está.
 * `text` é o texto renderizado da parte dele, ou `null` se ela foi excluída. Sem o trecho, a nota vira
 * um post-it que o cita, e um grifo sem nota não muda (RN-32).
 */
export function relocateHighlight(highlight: HighlightNote, text: string | null): Note | null {
  const range = text === null ? null : locateHighlight(text, highlight.anchor)
  const anchor = text !== null && range ? createHighlightAnchor(text, range) : null
  if (anchor) {
    const { quote, before, after, position } = highlight.anchor
    const isSame =
      anchor.quote === quote && anchor.before === before && anchor.after === after && anchor.position === position
    return isSame ? null : { ...highlight, anchor }
  }

  if (highlight.text.trim() === '') return null
  const { id, created } = highlight
  return { id, type: 'sticky', created, text: `> ${escapeMarkdown(highlight.anchor.quote)}\n\n${highlight.text}` }
}

/** O trecho é texto puro e de uma linha só: um `*` ou um `1.` dele não pode virar formatação. */
function escapeMarkdown(quote: string): string {
  return quote
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\\`*_[\]<&]/g, '\\$&')
    .replace(/^[#+\-~>]/, '\\$&')
    .replace(/^(\d+)([.)])/, '$1\\$2')
}
