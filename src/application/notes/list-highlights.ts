import { locateHighlight, type TextRange } from '../../domain/notes/highlight-anchor'
import type { VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'

/** O texto renderizado de uma parte, como a tela o mostra. */
export interface RenderedPart {
  partId: string
  text: string
}

export interface HighlightDetails {
  id: string
  /** Enviada de volta ao salvar ou excluir, para não passar por cima de uma mudança feita por fora. */
  revision: string
  partId: string
  quote: string
  /** Vazia em um grifo sem nota (RN-30). */
  note: string
  /** `null` se o trecho não foi encontrado. Nada é gravado por causa disso. */
  range: TextRange | null
}

/** Os grifos na ordem do texto, com os que perderam o trecho no fim. */
export function listHighlights(
  index: Pick<VaultIndexPort, 'item' | 'notesOf'>,
  input: { storyId: string; texts: readonly RenderedPart[] },
): HighlightDetails[] {
  const story = findItem(index, 'story', input.storyId)
  if (!story) return []
  const order = new Map(input.texts.map(({ partId, text }, position) => [partId, { position, text }]))
  const placeOf = ({ partId, range }: HighlightDetails) =>
    range ? (order.get(partId)?.position ?? order.size) : order.size

  return index
    .notesOf(story.path)
    .flatMap(({ revision, value: note }): HighlightDetails[] => {
      if (note.type !== 'highlight') return []
      const { id, part: partId, anchor, text } = note
      const rendered = order.get(partId)
      const range = rendered ? locateHighlight(rendered.text, anchor) : null
      return [{ id, revision, partId, quote: anchor.quote, note: text, range }]
    })
    .sort((a, b) => placeOf(a) - placeOf(b) || (a.range?.start ?? 0) - (b.range?.start ?? 0))
}
