import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { AppendResult, HistoryFileContents, HistoryPort, VaultProblem } from '../../application/ports'
import type { HistoryEvent } from '../../domain/history/history-event'
import { isId } from './fields'
import { formatEvent, parseEvent } from './history-line'
import { appendSafely, isMissing, readIfExists } from './safe-write'
import { decodeText } from './text'
import { toFileError, VaultFileError } from './vault-file-error'
import { VAULT_FILE } from './vault-paths'
import { parseVault } from './vault-settings-file'
import { createWriteQueue } from './write-queue'

const HISTORY_FOLDER = 'history'
const MONTH_FOLDER = /^\d{4}-\d{2}$/
const HISTORY_PATH = /^history\/\d{4}-\d{2}\/[^/\\:\0]+\.jsonl$/
const LINE_FEED = 0x0a

/** Lê o histórico de todas as instalações e acrescenta só no arquivo de `device`, o id desta. */
export class HistoryFiles implements HistoryPort {
  readonly #root: string
  readonly #device: string
  readonly #inOrder = createWriteQueue()

  constructor(root: string, device: string) {
    if (!isId(device)) throw new Error(`Invalid device id: ${device}`)
    this.#root = root
    this.#device = device
  }

  async readAll(): Promise<HistoryFileContents[]> {
    const files: HistoryFileContents[] = []
    for (const month of await this.#list(HISTORY_FOLDER, files)) {
      if (!month.isDirectory() || !MONTH_FOLDER.test(month.name)) continue
      const folder = `${HISTORY_FOLDER}/${month.name}`
      for (const entry of await this.#list(folder, files)) {
        const path = `${folder}/${entry.name}`
        if (entry.isFile() && HISTORY_PATH.test(path)) files.push(await this.read(path))
      }
    }
    return files
  }

  async read(path: string): Promise<HistoryFileContents> {
    if (!HISTORY_PATH.test(path)) throw new Error(`Not a history path: ${path}`)
    try {
      return { path, ...parseLines(path, decodeText(await readFile(join(this.#root, path)))) }
    } catch (error) {
      return { path, events: [], problems: [toFileError(error).toProblem(path)] }
    }
  }

  append(event: HistoryEvent): Promise<AppendResult> {
    return this.#inOrder(async () => {
      // Um `git pull` pode trazer um formato mais novo com o app aberto (RN-54).
      const vaultProblem = await this.#check(VAULT_FILE, async (file) => {
        parseVault(decodeText(await readFile(file)))
      })
      if (vaultProblem) return { status: 'problem', problem: vaultProblem }

      let line: string
      try {
        line = formatEvent(event)
      } catch (error) {
        if (!(error instanceof VaultFileError)) throw error
        return { status: 'rejected', problem: error.toProblem('') }
      }

      // O mês é o do fuso do evento, como está escrito nele.
      const path = `${HISTORY_FOLDER}/${event.at.slice(0, 7)}/${this.#device}.jsonl`
      let separator = ''
      const fileProblem = await this.#check(path, async (file) => {
        const current = await readIfExists(file)
        if (current === null) return
        decodeText(current)
        // Uma queda de energia pode ter cortado a última linha: a nova não pode se juntar a ela.
        if (current.length > 0 && current.at(-1) !== LINE_FEED) separator = '\n'
      })
      if (fileProblem) return { status: 'problem', problem: fileProblem }

      await appendSafely(join(this.#root, path), Buffer.from(`${separator}${line}\n`))
      return { status: 'saved', path }
    })
  }

  async #check(path: string, action: (file: string) => Promise<void>): Promise<VaultProblem | null> {
    try {
      await action(join(this.#root, path))
      return null
    } catch (error) {
      return toFileError(error).toProblem(path)
    }
  }

  /** Conteúdo da pasta, sempre na mesma ordem. Uma pasta ilegível entra em `files` só com o problema. */
  async #list(folder: string, files: HistoryFileContents[]) {
    try {
      const entries = await readdir(join(this.#root, folder), { withFileTypes: true })
      return entries.sort((a, b) => (a.name < b.name ? -1 : 1))
    } catch (error) {
      // Pasta ausente é o mesmo que vazia: o git não guarda pastas vazias.
      if (!isMissing(error)) files.push({ path: folder, events: [], problems: [toFileError(error).toProblem(folder)] })
      return []
    }
  }
}

function parseLines(path: string, text: string): Omit<HistoryFileContents, 'path'> {
  const events: HistoryEvent[] = []
  const problems: VaultProblem[] = []
  const lines = text.split('\n')
  lines.forEach((line, index) => {
    if (line.trim() === '') return
    try {
      events.push(parseEvent(line))
    } catch (error) {
      const fileError = toFileError(error)
      // Sem quebra no fim, a última linha foi cortada no meio da gravação.
      const isCut = index === lines.length - 1 && fileError.reason === 'invalid-json'
      if (!isCut) problems.push({ ...fileError.toProblem(path), line: index + 1 })
    }
  })
  return { events, problems }
}
