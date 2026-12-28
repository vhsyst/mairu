import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type MairuApi } from '../shared/ipc'

const api: MairuApi = {
  system: {
    getSqliteVersion: () => ipcRenderer.invoke(IPC_CHANNELS.getSqliteVersion),
  },
  audioTest: {
    getUrl: () => ipcRenderer.invoke(IPC_CHANNELS.getTestAudioUrl),
  },
  highlightTest: {
    isEnabled: () => ipcRenderer.invoke(IPC_CHANNELS.isHighlightTestEnabled),
    create: (text, range) => ipcRenderer.invoke(IPC_CHANNELS.createTestHighlight, text, range),
    locate: (text, anchor) => ipcRenderer.invoke(IPC_CHANNELS.locateTestHighlight, text, anchor),
  },
}

contextBridge.exposeInMainWorld('mairu', api)
