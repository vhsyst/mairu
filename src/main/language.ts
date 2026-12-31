import { app, BrowserWindow, ipcMain } from 'electron'
import { changeLanguage, languageInUse, loadLanguage } from '../application/language/change-language'
import type { PreferencesPort } from '../application/ports'
import { IPC_CHANNELS, type LanguageChoice, type LanguageState } from '../shared/ipc'
import { type Texts, textsOf } from '../shared/locales'

let choice: LanguageChoice = 'system'

/**
 * Lê o idioma guardado (RN-57). Chame antes do `ready`: o campo de data é do Chromium, que só aceita um
 * idioma ao abrir. Por isso, uma troca com o app aberto só chega a esse campo na próxima abertura.
 */
export async function readLanguage(preferences: PreferencesPort): Promise<void> {
  choice = await loadLanguage(preferences)
  if (choice !== 'system') app.commandLine.appendSwitch('lang', choice)
}

/** Chame depois do `ready`: antes, o Electron não informa os idiomas do sistema. */
export function startLanguage(preferences: PreferencesPort): void {
  const display = {
    apply: (next: LanguageChoice) => {
      choice = next
      for (const window of BrowserWindow.getAllWindows())
        window.webContents.send(IPC_CHANNELS.languageChanged, languageState())
    },
  }
  ipcMain.handle(IPC_CHANNELS.getLanguage, languageState)
  ipcMain.handle(IPC_CHANNELS.changeLanguage, (_event, language: unknown): Promise<boolean> =>
    changeLanguage(language, display, preferences),
  )
}

/** Os textos das janelas do sistema, no idioma atual. */
export function texts(): Texts {
  return textsOf(languageState().language)
}

function languageState(): LanguageState {
  return { choice, language: languageInUse(choice, app.getPreferredSystemLanguages()) }
}
