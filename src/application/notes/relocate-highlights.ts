import { relocateHighlight } from '../../domain/notes/relocate-highlight'
import type { VaultFilesPort, VaultIndexPort } from '../ports'
import type { RenderedPart } from './list-highlights'

/**
 * Ajusta os grifos de uma história que acabou de ser gravada (RN-32). `texts` são todas as partes dela.
 * Uma nota que não pôde ser gravada fica como está, e o próximo salvamento da história tenta de novo.
 */
export async function relocateHighlights(
  deps: { files: Pick<VaultFilesPort, 'save'>; index: Pick<VaultIndexPort, 'notesOf' | 'saveItem'> },
  input: { storyPath: string; texts: readonly RenderedPart[] },
): Promise<void> {
  const texts = new Map(input.texts.map(({ partId, text }) => [partId, text]))
  for (const note of deps.index.notesOf(input.storyPath)) {
    if (note.value.type !== 'highlight') continue
    const value = relocateHighlight(note.value, texts.get(note.value.part) ?? null)
    if (!value) continue
    try {
      const result = await deps.files.save(note, { kind: 'note', value })
      if (result.status === 'saved') await deps.index.saveItem(result.stored)
    } catch (error) {
      console.error('Falha ao ajustar um grifo:', error)
    }
  }
}
