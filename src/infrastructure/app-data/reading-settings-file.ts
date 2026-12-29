import type { ReadingSettings, ReadingSettingsPort } from '../../application/ports'
import { DEFAULT_FONT_SIZE, isFontSize } from '../../domain/stories/font-size'
import { isObject } from '../vault/json'
import { createWriteQueue } from '../vault/write-queue'
import { AppDataFile } from './app-data-file'

const DEFAULTS: ReadingSettings = { fontSize: DEFAULT_FONT_SIZE }

/** As escolhas de leitura, na pasta de dados do app. */
export class ReadingSettingsFile implements ReadingSettingsPort {
  readonly #file: AppDataFile<ReadingSettings>
  readonly #inOrder = createWriteQueue()

  constructor(dataFolder: string) {
    this.#file = new AppDataFile(dataFolder, 'reading.json', parseSettings)
  }

  read(): Promise<ReadingSettings> {
    return this.#inOrder(async () => (await this.#file.read()) ?? DEFAULTS)
  }

  update(change: (settings: ReadingSettings) => ReadingSettings): Promise<ReadingSettings> {
    return this.#inOrder(async () => {
      const settings = change((await this.#file.read()) ?? DEFAULTS)
      await this.#file.write(settings)
      return settings
    })
  }
}

function parseSettings(json: unknown): ReadingSettings | null {
  return isObject(json) && isFontSize(json['fontSize']) ? { fontSize: json['fontSize'] } : null
}
