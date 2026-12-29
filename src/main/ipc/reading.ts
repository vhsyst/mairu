import { ipcMain } from 'electron'
import { saveNotesVisibility, showNotesVisibility } from '../../application/notes/notes-visibility'
import { saveFontSize, showFontSize } from '../../application/stories/font-size'
import { ReadingSettingsFile } from '../../infrastructure/app-data/reading-settings-file'
import { type FontSizeChange, type FontSizeState, IPC_CHANNELS } from '../../shared/ipc'

export function registerReadingIpc(dataFolder: string): void {
  const settings = new ReadingSettingsFile(dataFolder)

  ipcMain.handle(IPC_CHANNELS.showFontSize, (): Promise<FontSizeState> => showFontSize(settings))
  ipcMain.handle(
    IPC_CHANNELS.changeFontSize,
    (_event, change: unknown): Promise<FontSizeState> => saveFontSize(settings, fontSizeChange(change)),
  )
  ipcMain.handle(IPC_CHANNELS.showNotesVisibility, (): Promise<boolean> => showNotesVisibility(settings))
  ipcMain.handle(IPC_CHANNELS.saveNotesVisibility, (_event, visible: unknown): Promise<void> => {
    if (typeof visible !== 'boolean') throw new Error('Visibilidade inválida')
    return saveNotesVisibility(settings, visible)
  })
}

function fontSizeChange(value: unknown): FontSizeChange {
  if (value !== 'increase' && value !== 'decrease' && value !== 'reset') throw new Error('Mudança de fonte inválida')
  return value
}
