import { ipcMain } from 'electron'
import { createCard } from '../../application/decks/create-card'
import { createDeck } from '../../application/decks/create-deck'
import { deleteCard } from '../../application/decks/delete-card'
import { deleteDeck } from '../../application/decks/delete-deck'
import { editCard } from '../../application/decks/edit-card'
import { editDeck } from '../../application/decks/edit-deck'
import { listDecks } from '../../application/decks/list-decks'
import { moveCard } from '../../application/decks/move-card'
import { showDeck } from '../../application/decks/show-deck'
import { createId } from '../../infrastructure/vault/create-id'
import {
  type AudioChange,
  type CardText,
  type DeckDetails,
  type DeckInput,
  type DeckSummary,
  type DeleteOutcome,
  IPC_CHANNELS,
  type MoveOutcome,
  type SaveOutcome,
} from '../../shared/ipc'
import type { OpenVault, VaultActionDeps } from '../open-vault'
import type { ChosenAudios } from './audio'
import { number, text } from './input'
import { runItemAction } from './run-item-action'

export function registerDecksIpc(vaults: OpenVault, audios: ChosenAudios): void {
  const run = <T extends SaveOutcome | DeleteOutcome | MoveOutcome>(action: (deps: VaultActionDeps) => Promise<T>) =>
    runItemAction(vaults, action)

  const creation = { now: () => new Date(), newId: createId }

  ipcMain.handle(IPC_CHANNELS.listDecks, (): DeckSummary[] => {
    const { parts } = vaults
    return parts ? listDecks(parts.index) : []
  })
  ipcMain.handle(IPC_CHANNELS.showDeck, (_event, id: unknown): DeckDetails | null => {
    const { parts } = vaults
    return parts ? showDeck(parts.index, text(id)) : null
  })
  ipcMain.handle(IPC_CHANNELS.createDeck, (_event, input: unknown) => {
    const deck = deckInput(input)
    return run<SaveOutcome>((deps) => createDeck({ ...deps, ...creation }, deck))
  })
  ipcMain.handle(IPC_CHANNELS.editDeck, (_event, id: unknown, revision: unknown, input: unknown) => {
    const deck = { id: text(id), revision: text(revision), ...deckInput(input) }
    return run<SaveOutcome>((deps) => editDeck(deps, deck))
  })
  ipcMain.handle(IPC_CHANNELS.deleteDeck, (_event, id: unknown, cards: unknown) => {
    const deck = { id: text(id), cards: number(cards) }
    return run<DeleteOutcome>((deps) => deleteDeck(deps, deck))
  })
  ipcMain.handle(IPC_CHANNELS.createCard, (_event, deckId: unknown, input: unknown, chosenId: unknown) => {
    const audioSource = chosenId === null ? null : audios.sourceOf(chosenId)
    const card = { deckId: text(deckId), ...cardText(input), audioSource }
    return run<SaveOutcome>((deps) => createCard({ ...deps, ...creation }, card))
  })
  ipcMain.handle(
    IPC_CHANNELS.editCard,
    (_event, id: unknown, revision: unknown, input: unknown, change: AudioChange) => {
      const audio = audios.toFileChange(change)
      const card = { id: text(id), revision: text(revision), ...cardText(input), audio }
      return run<SaveOutcome>((deps) => editCard(deps, card))
    },
  )
  ipcMain.handle(IPC_CHANNELS.moveCard, (_event, id: unknown, revision: unknown, deckId: unknown) => {
    const move = { id: text(id), revision: text(revision), deckId: text(deckId) }
    return run<MoveOutcome>((deps) => moveCard(deps, move))
  })
  ipcMain.handle(IPC_CHANNELS.deleteCard, (_event, id: unknown, revision: unknown) => {
    const card = { id: text(id), revision: text(revision) }
    return run<DeleteOutcome>((deps) => deleteCard(deps, card))
  })
}

function deckInput(input: unknown): DeckInput {
  const { name, description, stories } = input as DeckInput
  if (!Array.isArray(stories)) throw new Error('Histórias inválidas')
  return { name: text(name), description: text(description), stories: stories.map(text) }
}

function cardText(input: unknown): CardText {
  const { front, back } = input as CardText
  return { front: text(front), back: text(back) }
}
