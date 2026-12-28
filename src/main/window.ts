import { join } from 'node:path'
import { BrowserWindow } from 'electron'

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
  window.once('ready-to-show', () => window.show())

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (devServerUrl) void window.loadURL(devServerUrl)
  else void window.loadFile(join(import.meta.dirname, '../renderer/index.html'))
}
