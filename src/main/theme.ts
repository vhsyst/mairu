import { BrowserWindow, ipcMain, nativeTheme } from 'electron'
import { changeTheme, loadTheme } from '../application/theme/change-theme'
import { PreferencesFile } from '../infrastructure/app-data/preferences-file'
import { IPC_CHANNELS, type ThemeState } from '../shared/ipc'

/** Aplica o tema guardado. Chame antes de criar a janela, para ela não piscar em outra cor (RF-42). */
export async function startTheme(dataFolder: string): Promise<void> {
  const preferences = new PreferencesFile(dataFolder)
  nativeTheme.themeSource = await loadTheme(preferences)

  const display = {
    apply: (theme: ThemeState['theme']) => {
      nativeTheme.themeSource = theme
      // De "Escuro" para "Igual ao sistema", a aparência pode não mudar, e o Electron não avisa.
      notifyWindows()
    },
  }
  ipcMain.handle(IPC_CHANNELS.getTheme, themeState)
  ipcMain.handle(IPC_CHANNELS.changeTheme, (_event, theme: unknown): Promise<boolean> =>
    changeTheme(theme, display, preferences),
  )
  nativeTheme.on('updated', notifyWindows)
}

/** O `canvas` do tema, que aparece antes de a página carregar. */
export function windowBackground(): string {
  return nativeTheme.shouldUseDarkColors ? '#150730' : '#f4effc'
}

function themeState(): ThemeState {
  return { theme: nativeTheme.themeSource, dark: nativeTheme.shouldUseDarkColors }
}

function notifyWindows(): void {
  for (const window of BrowserWindow.getAllWindows()) {
    window.setBackgroundColor(windowBackground())
    window.webContents.send(IPC_CHANNELS.themeChanged, themeState())
  }
}
