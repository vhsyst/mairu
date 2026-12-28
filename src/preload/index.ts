import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC_CHANNELS, type MairuApi, type VaultsState } from '../shared/ipc'

const api: MairuApi = {
  vaults: {
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.getVaultsState),
    onStateChanged: (listener) => {
      const handle = (_event: IpcRendererEvent, state: VaultsState) => listener(state)
      ipcRenderer.on(IPC_CHANNELS.vaultsStateChanged, handle)
      return () => ipcRenderer.off(IPC_CHANNELS.vaultsStateChanged, handle)
    },
    chooseNewFolder: () => ipcRenderer.invoke(IPC_CHANNELS.chooseNewVaultFolder),
    create: (name) => ipcRenderer.invoke(IPC_CHANNELS.createVault, name),
    openFolder: () => ipcRenderer.invoke(IPC_CHANNELS.openVaultFolder),
    open: (path) => ipcRenderer.invoke(IPC_CHANNELS.openVault, path),
    removeRecent: (path) => ipcRenderer.invoke(IPC_CHANNELS.removeRecentVault, path),
    dismissProblem: () => ipcRenderer.invoke(IPC_CHANNELS.dismissVaultProblem),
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
