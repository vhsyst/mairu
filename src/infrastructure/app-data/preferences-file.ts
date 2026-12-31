import type { PreferencesPort } from '../../application/ports'
import { DEFAULT_LANGUAGE, isLanguageChoice, type LanguageChoice } from '../../domain/language/language'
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

  // Um valor desconhecido pode ser de uma versão mais nova: o arquivo fica como está.
  async readTheme(): Promise<Theme> {
    const theme = await this.#read('theme')
    return isTheme(theme) ? theme : DEFAULT_THEME
  }

  saveTheme(theme: Theme): Promise<void> {
    return this.#save({ theme })
  }

  async readLanguage(): Promise<LanguageChoice> {
    const language = await this.#read('language')
    return isLanguageChoice(language) ? language : DEFAULT_LANGUAGE
  }

  saveLanguage(language: LanguageChoice): Promise<void> {
    return this.#save({ language })
  }

  #read(field: string): Promise<unknown> {
    return this.#inOrder(async () => (await this.#file.read())?.[field])
  }

  #save(change: Record<string, unknown>): Promise<void> {
    return this.#inOrder(async () => this.#file.write({ ...(await this.#file.read()), ...change }))
  }
}
