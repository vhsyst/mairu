import { ipcMain } from 'electron'
import { readSqliteVersion } from '../../infrastructure/index/sqlite-version'
import { IPC_CHANNELS } from '../../shared/ipc'

export function registerSystemIpc(): void {
  ipcMain.handle(IPC_CHANNELS.getSqliteVersion, () => readSqliteVersion())
}
