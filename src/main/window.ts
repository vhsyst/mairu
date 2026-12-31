import { join } from 'node:path'
import { BrowserWindow, dialog } from 'electron'
import { texts } from './language'
import { windowBackground } from './theme'

// O Windows usa o .ico, que tem um desenho próprio para tamanhos pequenos.
const ICON_PATH = join(
  import.meta.dirname,
  '../../build',
  process.platform === 'win32' ? 'icon.ico' : 'icons/512x512.png',
)

export function createMainWindow(): void {
  const window = new BrowserWindow({
    title: 'Mairú',
    icon: ICON_PATH,
    width: 1100,
    height: 760,
    minWidth: 480,
    minHeight: 480,
    show: false,
    backgroundColor: windowBackground(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, '../preload/index.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  })

  // O app tem uma página só: nada abre outra janela nem navega para fora.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  // A tela segura a janela quando há mudanças não salvas, e só aqui dá para perguntar.
  window.webContents.on('will-prevent-unload', (event) => {
    const { unsaved } = texts()
    const choice = dialog.showMessageBoxSync(window, {
      type: 'warning',
      message: unsaved.closeTitle,
      detail: unsaved.closeDescription,
      buttons: [unsaved.stay, unsaved.close],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
    })
    // Aqui, impedir o aviso é deixar a janela fechar.
    if (choice === 1) event.preventDefault()
  })
  window.once('ready-to-show', () => window.show())

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (devServerUrl) void window.loadURL(devServerUrl)
  else void window.loadFile(join(import.meta.dirname, '../renderer/index.html'))
}
