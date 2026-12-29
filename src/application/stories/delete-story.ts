import { releaseAudios, type ReleaseAudioDeps } from '../audio/item-audio'
import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { blockedBy, CHANGED_OUTSIDE, type DeleteOutcome, findProblemBeside } from '../vaults/outcome'
import { audiosOf } from './story-content'

/**
 * Exclui a história com as partes e as notas. Os decks ligados a ela não mudam (RN-06). `notes` é a
 * quantidade que o usuário viu ao confirmar.
 */
export async function deleteStory(
  deps: ReleaseAudioDeps & {
    files: Pick<VaultFilesPort, 'removeStory'>
    index: Pick<VaultIndexPort, 'item' | 'notesOf' | 'removeItems'>
  },
  input: { id: string; revision: string; notes: number },
): Promise<DeleteOutcome> {
  if (!(await deps.sync())) return CHANGED_OUTSIDE
  const story = findItem(deps.index, 'story', input.id)
  if (story?.revision !== input.revision) return CHANGED_OUTSIDE

  // Uma nota com problema não aparece na contagem, e iria para a lixeira sem o usuário saber.
  const problem = findProblemBeside(deps.index.problems(), story.path)
  if (problem) return blockedBy(problem)

  const notes = deps.index.notesOf(story.path)
  if (notes.length !== input.notes) return CHANGED_OUTSIDE

  const result = await deps.files.removeStory(story, notes)
  if (result.status === 'problem') return blockedBy(result.problem)
  if (result.status !== 'removed') return result
  await deps.index.removeItems([story, ...notes].map(({ path }) => path))
  await releaseAudios(deps, audiosOf(story.value))
  return { status: 'deleted' }
}
