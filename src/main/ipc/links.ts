import { ipcMain, shell } from 'electron'
import { openLink } from '../../application/links/open-link'
import { IPC_CHANNELS } from '../../shared/ipc'
import { text } from './input'

export function registerLinksIpc(): void {
  ipcMain.handle(IPC_CHANNELS.openLink, (_event, link: unknown) =>
    openLink({ openInBrowser: (url) => shell.openExternal(url) }, text(link)),
  )
}
