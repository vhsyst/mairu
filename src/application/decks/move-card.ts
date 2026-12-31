import type { VaultFilesPort, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'
import { type Blocked, blockedBy, CHANGED_OUTSIDE } from '../vaults/outcome'

export type MoveOutcome = { status: 'moved' } | Blocked

/** Leva um card para outro deck. Só a pasta do arquivo muda (RN-62). */
export async function moveCard(
  deps: {
    files: Pick<VaultFilesPort, 'moveCard'>
    index: Pick<VaultIndexPort, 'item' | 'moveItem'>
  },
  input: { id: string; revision: string; deckId: string },
): Promise<MoveOutcome> {
  const card = findItem(deps.index, 'card', input.id)
  const deck = findItem(deps.index, 'deck', input.deckId)
  if (card?.revision !== input.revision || !deck) return CHANGED_OUTSIDE
  if (card.parentPath === deck.path) return { status: 'moved' }

  const result = await deps.files.moveCard(card, deck.path)
  if (result.status === 'problem') return blockedBy(result.problem)
  if (result.status !== 'moved') return result
  await deps.index.moveItem(card.path, result.stored)
  return { status: 'moved' }
}
