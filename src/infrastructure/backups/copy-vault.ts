import {
  chmodSync,
  closeSync,
  copyFileSync,
  type Dirent,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { dirname, extname, join } from 'node:path'
import type { BackupProgress } from '../../application/ports'
import { AUDIO_EXTENSIONS } from '../audio/resolve-audio-path'
import { BUSY_CODES, errorCode, isMissing, RETRY_DELAYS } from '../vault/safe-write'
import { HISTORY_FOLDER, ITEM_FOLDERS, VAULT_FILE } from '../vault/vault-paths'

const PROGRESS_STEP = 500
const GIT_FILES = ['.gitattributes', '.gitignore']

export type BackupTask =
  | { type: 'copy'; root: string; target: string }
  /** Só termina com a cópia inteira no disco. */
  | { type: 'flush'; path: string }
  /** Apaga uma cópia, ou o que sobrou de uma. */
  | { type: 'remove'; path: string }

/**
 * Tudo aqui é síncrono, para rodar em um worker: as versões assíncronas dividiriam com o resto do app as
 * poucas threads que o Node usa para o disco, e atrasariam a abertura do vault.
 */
export function runBackupTask(task: BackupTask, onProgress: (progress: BackupProgress) => void = () => {}): void {
  if (task.type === 'copy') copyVault(task.root, task.target, onProgress)
  else if (task.type === 'flush') flushFolder(task.path)
  else rmSync(task.path, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}

/** Copia os textos e o histórico, byte a byte, também os arquivos com problema (RN-87). */
function copyVault(root: string, target: string, onProgress: (progress: BackupProgress) => void): void {
  mkdirSync(target, { recursive: true })
  // Sem ele, a cópia não abriria como vault: se faltar, é uma falha.
  copyFile(join(root, VAULT_FILE), join(target, VAULT_FILE))

  const paths = [...GIT_FILES, ...[...ITEM_FOLDERS, HISTORY_FOLDER].flatMap((folder) => listTexts(root, folder))]
  const folders = new Set([target])
  paths.forEach((path, index) => {
    const folder = dirname(join(target, path))
    if (!folders.has(folder)) {
      mkdirSync(folder, { recursive: true })
      folders.add(folder)
    }
    try {
      copyFile(join(root, path), join(target, path))
    } catch (error) {
      // Um arquivo excluído ou movido no app enquanto a cópia é feita. Os do git são opcionais.
      if (!isMissing(error)) throw error
    }
    if ((index + 1) % PROGRESS_STEP === 0) onProgress({ done: index + 1, total: paths.length })
  })
}

/** Inclui arquivos que esta versão não conhece. Links simbólicos poderiam sair do vault e ficam de fora. */
function listTexts(root: string, folder: string): string[] {
  let entries: Dirent[]
  try {
    entries = readdirSync(join(root, folder), { withFileTypes: true })
  } catch (error) {
    // O git não guarda pastas vazias.
    if (isMissing(error)) return []
    throw error
  }
  return entries.flatMap((entry) => {
    const path = `${folder}/${entry.name}`
    if (entry.name.startsWith('.')) return []
    if (entry.isDirectory()) return listTexts(root, path)
    const extension = extname(entry.name).toLowerCase()
    return entry.isFile() && extension !== '.tmp' && !AUDIO_EXTENSIONS.includes(extension) ? [path] : []
  })
}

function copyFile(source: string, target: string): void {
  retryWhileBusy(() => copyFileSync(source, target))
  // Uma cópia só de leitura não poderia ser gravada no disco agora, nem apagada depois no Windows.
  chmodSync(target, 0o644)
}

/** Sem isto, uma queda de energia poderia deixar arquivos vazios em uma cópia dada como completa. */
function flushFolder(path: string): void {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.isDirectory()) flushFolder(join(path, entry.name))
    else syncToDisk(join(path, entry.name), 'r+')
  }
  // O Windows não aceita abrir pastas.
  if (process.platform !== 'win32') syncToDisk(path, 'r')
}

function syncToDisk(path: string, flags: 'r' | 'r+'): void {
  const file = openSync(path, flags)
  try {
    fsyncSync(file)
  } finally {
    closeSync(file)
  }
}

/** Como a de `safe-write.ts`, mas parando a thread. */
function retryWhileBusy(action: () => void): void {
  for (const delay of RETRY_DELAYS) {
    try {
      return action()
    } catch (error) {
      if (!BUSY_CODES.includes(errorCode(error))) throw error
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delay)
    }
  }
  action()
}
