import type { HighlightAnchor } from './highlight-anchor'

interface NoteBase {
  id: string
  /** ISO 8601 com fuso, como está no arquivo. */
  created: string
  text: string
}

/** Grifo. Texto vazio significa grifo sem nota (RN-30). */
export interface HighlightNote extends NoteBase {
  type: 'highlight'
  part: string
  anchor: HighlightAnchor
  color: string
}

/** Post-it geral da história. */
export interface StickyNote extends NoteBase {
  type: 'sticky'
}

export type Note = HighlightNote | StickyNote
