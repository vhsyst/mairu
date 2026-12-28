import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type MairuApi } from '../shared/ipc'

const api: MairuApi = {
  system: {
    getSqliteVersion: () => ipcRenderer.invoke(IPC_CHANNELS.getSqliteVersion),
  },
  audioTest: {
    getUrl: () => ipcRenderer.invoke(IPC_CHANNELS.getTestAudioUrl),
  },
}

contextBridge.exposeInMainWorld('mairu', api)
