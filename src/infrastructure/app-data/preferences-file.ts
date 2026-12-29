import type { PreferencesPort } from '../../application/ports'
import { DEFAULT_THEME, isTheme, type Theme } from '../../domain/theme/theme'
import { isObject } from '../vault/json'
import { createWriteQueue } from '../vault/write-queue'
import { AppDataFile } from './app-data-file'

/** As preferências do app nesta máquina. Um campo desconhecido é preservado ao gravar. */
export class PreferencesFile implements PreferencesPort {
  readonly #file: AppDataFile<Record<string, unknown>>
  readonly #inOrder = createWriteQueue()

  constructor(dataFolder: string) {
    this.#file = new AppDataFile(dataFolder, 'preferences.json', (json) => (isObject(json) ? json : null))
  }

  readTheme(): Promise<Theme> {
    return this.#inOrder(async () => {
      const theme = (await this.#file.read())?.['theme']
      // Um valor desconhecido pode ser de uma versão mais nova: o arquivo fica como está.
      return isTheme(theme) ? theme : DEFAULT_THEME
    })
  }

  saveTheme(theme: Theme): Promise<void> {
    return this.#inOrder(async () => this.#file.write({ ...(await this.#file.read()), theme }))
  }
}
