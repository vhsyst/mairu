import {
  createHighlightAnchor as createAnchor,
  type HighlightAnchor,
  type TextRange,
} from '../../domain/notes/highlight-anchor'

/** O usuário grifa um trecho do texto renderizado de uma parte. */
export function createHighlightAnchor(input: { text: string; range: TextRange }): HighlightAnchor | null {
  return createAnchor(input.text, input.range)
}
