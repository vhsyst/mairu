import { ipcMain } from 'electron'
import { locateInText } from '../../application/search/locate-in-text'
import { searchVault } from '../../application/search/search-vault'
import { IPC_CHANNELS, type SearchGroup, type TextRange } from '../../shared/ipc'
import type { OpenVault } from '../open-vault'
import { text } from './input'

export function registerSearchIpc(vaults: OpenVault): void {
  ipcMain.handle(IPC_CHANNELS.findInVault, (_event, search: unknown, openStoryId: unknown): SearchGroup[] => {
    const { parts } = vaults
    return parts ? searchVault(parts.index, text(search), openStoryId === null ? null : text(openStoryId)) : []
  })
  ipcMain.handle(IPC_CHANNELS.locateInText, (_event, search: unknown, content: unknown): TextRange[] =>
    locateInText(text(search), text(content)),
  )
}
