import { basename } from 'node:path'
import { BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent, type OpenDialogOptions } from 'electron'
import type { AudioChange as FileAudioChange } from '../../application/decks/audio'
import { createCard } from '../../application/decks/create-card'
import { createDeck } from '../../application/decks/create-deck'
import { deleteCard } from '../../application/decks/delete-card'
import { deleteDeck } from '../../application/decks/delete-deck'
import { editCard } from '../../application/decks/edit-card'
import { editDeck } from '../../application/decks/edit-deck'
import { listDecks } from '../../application/decks/list-decks'
import { showDeck } from '../../application/decks/show-deck'
import { AUDIO_EXTENSIONS } from '../../infrastructure/audio/resolve-audio-path'
import { createId } from '../../infrastructure/vault/create-id'
import {
  type AudioChange,
  type CardText,
  type ChosenAudio,
  type DeckDetails,
  type DeckSummary,
  type DeckText,
  type DeleteOutcome,
  IPC_CHANNELS,
  type SaveOutcome,
} from '../../shared/ipc'
import type { OpenVault, VaultActionDeps } from '../open-vault'

export function registerDecksIpc(vaults: OpenVault): void {
  // A tela não recebe nem envia caminhos: só o id de um arquivo que saiu da janela do sistema.
  const chosenAudios = new Map<string, string>()
  const sourceOf = (id: unknown): string => {
    const path = chosenAudios.get(text(id))
    if (path === undefined) throw new Error('Áudio desconhecido')
    return path
  }

  async function run<T extends SaveOutcome | DeleteOutcome>(action: (deps: VaultActionDeps) => Promise<T>): Promise<T> {
    const outcome = await vaults.run(action)
    // A tela ainda mostra a versão antiga do que mudou por fora.
    if (outcome.status === 'changed-outside') void vaults.refresh()
    return outcome
  }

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
    const deck = deckText(input)
    return run<SaveOutcome>((deps) => createDeck({ ...deps, ...creation }, deck))
  })
  ipcMain.handle(IPC_CHANNELS.editDeck, (_event, id: unknown, revision: unknown, input: unknown) => {
    const deck = { id: text(id), revision: text(revision), ...deckText(input) }
    return run<SaveOutcome>((deps) => editDeck(deps, deck))
  })
  ipcMain.handle(IPC_CHANNELS.deleteDeck, (_event, id: unknown, cards: unknown) => {
    if (typeof cards !== 'number') throw new Error('Quantidade inválida')
    const deck = { id: text(id), cards }
    return run<DeleteOutcome>((deps) => deleteDeck(deps, deck))
  })
  ipcMain.handle(IPC_CHANNELS.chooseCardAudio, async (event): Promise<ChosenAudio | null> => {
    const path = await chooseAudio(event)
    if (path === null) return null
    const id = createId()
    chosenAudios.set(id, path)
    return { id, name: basename(path) }
  })
  ipcMain.handle(IPC_CHANNELS.createCard, (_event, deckId: unknown, input: unknown, chosenId: unknown) => {
    const audioSource = chosenId === null ? null : sourceOf(chosenId)
    const card = { deckId: text(deckId), ...cardText(input), audioSource }
    return run<SaveOutcome>((deps) => createCard({ ...deps, ...creation }, card))
  })
  ipcMain.handle(
    IPC_CHANNELS.editCard,
    (_event, id: unknown, revision: unknown, input: unknown, change: AudioChange) => {
      const audio: FileAudioChange =
        change.type === 'replace' ? { type: 'replace', source: sourceOf(change.chosenId) } : { type: change.type }
      const card = { id: text(id), revision: text(revision), ...cardText(input), audio }
      return run<SaveOutcome>((deps) => editCard(deps, card))
    },
  )
  ipcMain.handle(IPC_CHANNELS.deleteCard, (_event, id: unknown, revision: unknown) => {
    const card = { id: text(id), revision: text(revision) }
    return run<DeleteOutcome>((deps) => deleteCard(deps, card))
  })
}

function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Texto inválido')
  return value
}

function deckText(input: unknown): DeckText {
  const { name, description } = input as DeckText
  return { name: text(name), description: text(description) }
}

function cardText(input: unknown): CardText {
  const { front, back } = input as CardText
  return { front: text(front), back: text(back) }
}

async function chooseAudio(event: IpcMainInvokeEvent): Promise<string | null> {
  const window = BrowserWindow.fromWebContents(event.sender)
  const options: OpenDialogOptions = {
    title: 'Escolha o áudio do card',
    buttonLabel: 'Usar este áudio',
    filters: [{ name: 'Áudio', extensions: AUDIO_EXTENSIONS.map((extension) => extension.slice(1)) }],
    properties: ['openFile'],
  }
  const result = await (window ? dialog.showOpenDialog(window, options) : dialog.showOpenDialog(options))
  return result.canceled ? null : (result.filePaths[0] ?? null)
}
