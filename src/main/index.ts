import { app, BrowserWindow } from 'electron'
import { getTestAudioRoot, registerAudioTestIpc } from './ipc/audio-test'
import { registerHighlightTestIpc } from './ipc/highlight-test'
import { registerSystemIpc } from './ipc/system'
import { handleMediaRequests, registerMediaScheme } from './media-protocol'
import { createMainWindow } from './window'

registerMediaScheme()

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

void app.whenReady().then(() => {
  registerSystemIpc()
  registerAudioTestIpc()
  registerHighlightTestIpc()
  handleMediaRequests(getTestAudioRoot)
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})
