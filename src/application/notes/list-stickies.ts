import type { VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'

export interface StickyDetails {
  id: string
  /** Enviada de volta ao salvar ou excluir, para não passar por cima de uma mudança feita por fora. */
  revision: string
  text: string
}

/** Os post-its da história, do mais antigo ao mais novo. */
export function listStickies(index: Pick<VaultIndexPort, 'item' | 'notesOf'>, storyId: string): StickyDetails[] {
  const story = findItem(index, 'story', storyId)
  if (!story) return []
  return (
    index
      .notesOf(story.path)
      .flatMap(({ revision, value: { type, id, created, text } }) =>
        type === 'sticky' ? [{ id, revision, text, at: Date.parse(created) }] : [],
      )
      // Pelo instante, porque o texto da data muda com o fuso.
      .sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1))
      .map(({ id, revision, text }) => ({ id, revision, text }))
  )
}
