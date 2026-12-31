import { hostname } from 'node:os'
import { join } from 'node:path'
import { app, BrowserWindow, shell } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc'
import { registerAudioIpc } from './ipc/audio'
import { registerDecksIpc } from './ipc/decks'
import { registerLinksIpc } from './ipc/links'
import { registerListeningIpc } from './ipc/listening'
import { registerNotesIpc } from './ipc/notes'
import { registerProblemsIpc } from './ipc/problems'
import { registerReadingIpc } from './ipc/reading'
import { registerReviewIpc } from './ipc/review'
import { registerStoriesIpc } from './ipc/stories'
import { registerVaultsIpc } from './ipc/vaults'
import { handleMediaRequests, registerMediaScheme } from './media-protocol'
import { OpenVault } from './open-vault'
import { denyPermissions } from './permissions'
import { startTheme } from './theme'
import { runBackupInWorker } from './vault-backups'
import { createVaultIndex } from './vault-index'
import { createMainWindow } from './window'

registerMediaScheme()

// O mesmo appId do electron-builder.yml: junta a janela ao atalho na barra de tarefas do Windows.
if (app.isPackaged) app.setAppUserModelId('dev.vhsyst.mairu')

// O `npm run dev` tem dados próprios, para não se misturar com o app instalado.
if (process.env['ELECTRON_RENDERER_URL']) app.setPath('userData', join(app.getPath('appData'), 'Mairú Dev'))

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Dois processos gravariam no mesmo arquivo do histórico.
if (app.requestSingleInstanceLock()) void app.whenReady().then(start)
else app.quit()

async function start(): Promise<void> {
  denyPermissions()
  await startTheme(app.getPath('userData'))
  const vaults = new OpenVault({
    dataFolder: app.getPath('userData'),
    computer: hostname(),
    version: app.getVersion(),
    createIndex: createVaultIndex,
    runBackup: runBackupInWorker,
    moveToTrash: (path) => shell.trashItem(path),
    onChange: (state) => {
      for (const window of BrowserWindow.getAllWindows())
        window.webContents.send(IPC_CHANNELS.vaultsStateChanged, state)
    },
  })

  registerVaultsIpc(vaults, vaults.start())
  registerProblemsIpc(vaults)
  const audios = registerAudioIpc()
  registerStoriesIpc(vaults, audios)
  registerNotesIpc(vaults)
  registerReadingIpc(app.getPath('userData'))
  registerDecksIpc(vaults, audios)
  registerReviewIpc(vaults)
  registerListeningIpc(vaults)
  registerLinksIpc()
  handleMediaRequests(() => vaults.parts?.root ?? null)
  createMainWindow()

  app.on('browser-window-focus', () => void vaults.refresh())
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows()
    if (!window) return createMainWindow()
    if (window.isMinimized()) window.restore()
    window.focus()
  })
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
}
