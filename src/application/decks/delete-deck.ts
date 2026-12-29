import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { releaseAudios, type ReleaseAudioDeps } from '../audio/item-audio'
import { findItem } from '../vaults/find-item'
import { blockedBy, CHANGED_OUTSIDE, type DeleteOutcome, findProblemBeside } from '../vaults/outcome'

/** Exclui o deck e seus cards (RN-15). `cards` é a quantidade que o usuário viu ao confirmar. */
export async function deleteDeck(
  deps: ReleaseAudioDeps & {
    files: Pick<VaultFilesPort, 'removeDeck'>
    index: Pick<VaultIndexPort, 'item' | 'cardsOf' | 'removeItems'>
  },
  input: { id: string; cards: number },
): Promise<DeleteOutcome> {
  if (!(await deps.sync())) return CHANGED_OUTSIDE
  const deck = findItem(deps.index, 'deck', input.id)
  if (!deck) return CHANGED_OUTSIDE

  // Um card com problema não aparece na contagem, e iria para a lixeira sem o usuário saber.
  const problem = findProblemBeside(deps.index.problems(), deck.path)
  if (problem) return blockedBy(problem)

  const cards = deps.index.cardsOf(deck.path)
  if (cards.length !== input.cards) return CHANGED_OUTSIDE

  const result = await deps.files.removeDeck(deck, cards)
  if (result.status === 'problem') return blockedBy(result.problem)
  if (result.status !== 'removed') return result
  await deps.index.removeItems([deck, ...cards].map(({ path }) => path))
  await releaseAudios(deps, cards.map(({ value }) => value.audio))
  return { status: 'deleted' }
}
