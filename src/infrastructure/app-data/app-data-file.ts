import { rename } from 'node:fs/promises'
import { join } from 'node:path'
import { readIfExists, revisionOf, writeSafely } from '../vault/safe-write'

/**
 * Um arquivo JSON na pasta de dados do app. `parse` devolve `null` se o conteúdo não servir: o arquivo
 * é guardado com o fim `.damaged`, e o app começa outro.
 */
export class AppDataFile<T> {
  readonly #path: string
  readonly #parse: (json: unknown) => T | null

  constructor(dataFolder: string, name: string, parse: (json: unknown) => T | null) {
    this.#path = join(dataFolder, name)
    this.#parse = parse
  }

  async read(): Promise<T | null> {
    const bytes = await readIfExists(this.#path)
    if (bytes === null) return null
    const value = this.#parse(parseJson(bytes))
    if (value === null) await rename(this.#path, `${this.#path}.damaged`)
    return value
  }

  async write(value: T): Promise<void> {
    const current = await readIfExists(this.#path)
    const bytes = Buffer.from(`${JSON.stringify(value, null, 2)}\n`)
    const result = await writeSafely(this.#path, bytes, current && revisionOf(current))
    if (result !== 'written') throw new Error(`Another program changed the file: ${this.#path}`)
  }
}

function parseJson(bytes: Buffer): unknown {
  try {
    return JSON.parse(bytes.toString('utf8'))
  } catch {
    return null
  }
}
