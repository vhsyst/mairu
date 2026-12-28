import {
  locateHighlight as locate,
  type HighlightAnchor,
  type TextRange,
} from '../../domain/notes/highlight-anchor'

/** Procura um grifo guardado no texto renderizado atual. `null`: o trecho foi apagado. */
export function locateHighlight(input: { text: string; anchor: HighlightAnchor }): TextRange | null {
  return locate(input.text, input.anchor)
}
