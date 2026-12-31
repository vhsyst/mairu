import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { AppendResult, HistoryFileContents, HistoryPort, VaultProblem } from '../../application/ports'
import type { HistoryEvent } from '../../domain/history/history-event'
import { isId } from './fields'
import { formatEvent, parseEvent } from './history-line'
import { listHistoryFiles } from './list-files'
import { appendSafely, readIfExists } from './safe-write'
import { decodeText } from './text'
import { toFileError, VaultFileError } from './vault-file-error'
import { HISTORY_FOLDER, isHistoryPath, VAULT_FILE } from './vault-paths'
import { parseVault } from './vault-settings-file'
import { createWriteQueue } from './write-queue'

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
    const { paths, problems } = await listHistoryFiles(this.#root)
    const files: HistoryFileContents[] = problems.map((problem) => ({
      path: problem.path,
      events: [],
      problems: [problem],
    }))
    for (const path of paths) files.push(await this.read(path))
    return files
  }

  read(path: string): Promise<HistoryFileContents> {
    return readHistoryFile(this.#root, path)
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
}

export async function readHistoryFile(root: string, path: string): Promise<HistoryFileContents> {
  if (!isHistoryPath(path)) throw new Error(`Not a history path: ${path}`)
  try {
    return { path, ...parseLines(path, decodeText(await readFile(join(root, path)))) }
  } catch (error) {
    return { path, events: [], problems: [toFileError(error).toProblem(path)] }
  }
}

function parseLines(path: string, text: string): Omit<HistoryFileContents, 'path'> {
  const events: HistoryEvent[] = []
  const problems: VaultProblem[] = []
  const lines = text.split('\n')
  lines.forEach((line, index) => {
    if (line.trim() === '') return
    try {
      const event = parseEvent(line)
      if (event) events.push(event)
    } catch (error) {
      const fileError = toFileError(error)
      // Sem quebra no fim, a última linha foi cortada no meio da gravação.
      const isCut = index === lines.length - 1 && fileError.reason === 'invalid-json'
      if (!isCut) problems.push({ ...fileError.toProblem(path), line: index + 1 })
    }
  })
  return { events, problems }
}
