import { basename } from 'node:path'
import { BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent, type OpenDialogOptions } from 'electron'
import type { AudioChange as FileAudioChange } from '../../application/audio/item-audio'
import { checkAudioSource } from '../../infrastructure/audio/check-audio-source'
import { AUDIO_EXTENSIONS } from '../../infrastructure/audio/resolve-audio-path'
import { createId } from '../../infrastructure/vault/create-id'
import { type AudioChange, type ChosenAudio, type DropAudioOutcome, IPC_CHANNELS } from '../../shared/ipc'
import { texts } from '../language'
import { text } from './input'

/** Os áudios que saíram da janela do sistema ou foram soltos no app. A tela só conhece o id deles, e nunca o caminho. */
export interface ChosenAudios {
  sourceOf(id: unknown): string
  /** Troca o id que veio da tela pelo arquivo escolhido. */
  toFileChange(change: AudioChange): FileAudioChange
}

export function registerAudioIpc(): ChosenAudios {
  const chosen = new Map<string, string>()
  const sourceOf = (id: unknown): string => {
    const path = chosen.get(text(id))
    if (path === undefined) throw new Error('Áudio desconhecido')
    return path
  }

  const remember = (path: string): ChosenAudio => {
    const id = createId()
    chosen.set(id, path)
    return { id, name: basename(path) }
  }

  ipcMain.handle(IPC_CHANNELS.chooseAudio, async (event): Promise<ChosenAudio | null> => {
    const path = await askForAudio(event)
    return path === null ? null : remember(path)
  })
  ipcMain.handle(IPC_CHANNELS.dropAudio, async (_event, source: unknown): Promise<DropAudioOutcome> => {
    const path = text(source)
    const check = await checkAudioSource(path)
    return check === 'accepted' ? { status: 'chosen', audio: remember(path) } : { status: 'refused', reason: check }
  })

  return {
    sourceOf,
    toFileChange(change) {
      switch (change.type) {
        case 'keep':
        case 'remove':
          return { type: change.type }
        case 'replace':
          return { type: 'replace', source: sourceOf(change.chosenId) }
        default:
          throw new Error('Mudança de áudio inválida')
      }
    },
  }
}

async function askForAudio(event: IpcMainInvokeEvent): Promise<string | null> {
  const window = BrowserWindow.fromWebContents(event.sender)
  const { audio } = texts()
  const options: OpenDialogOptions = {
    title: audio.dialogTitle,
    buttonLabel: audio.dialogButton,
    filters: [{ name: audio.fileType, extensions: AUDIO_EXTENSIONS.map((extension) => extension.slice(1)) }],
    properties: ['openFile'],
  }
  const result = await (window ? dialog.showOpenDialog(window, options) : dialog.showOpenDialog(options))
  return result.canceled ? null : (result.filePaths[0] ?? null)
}
