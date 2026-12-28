import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { releaseAudios, type ReleaseAudioDeps } from './audio'
import { findItem } from '../vaults/find-item'
import { blockedBy, CHANGED_OUTSIDE, type DeleteOutcome } from '../vaults/outcome'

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

  const folder = deck.path.slice(0, deck.path.lastIndexOf('/') + 1)
  // Um card com problema não aparece na contagem, e iria para a lixeira sem o usuário saber.
  const problem = deps.index.problems().find(({ path }) => `${path}/`.startsWith(folder))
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
