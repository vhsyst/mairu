import { app, BrowserWindow } from 'electron'
import { registerSystemIpc } from './ipc/system'
import { createMainWindow } from './window'

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

void app.whenReady().then(() => {
  registerSystemIpc()
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})
