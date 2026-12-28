import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'

/** No Windows, a mesma pasta pode ser escrita com maiúsculas ou minúsculas. */
export function pathKeyOf(path: string): string {
  const full = resolve(path)
  return process.platform === 'win32' ? full.toLowerCase() : full
}

/** Arquivo do índice de um vault, na pasta de dados do app e nunca dentro do vault. */
export function indexPathOf(dataFolder: string, vaultRoot: string): string {
  const hash = createHash('sha256').update(pathKeyOf(vaultRoot)).digest('hex').slice(0, 16)
  return join(dataFolder, 'indexes', `${hash}.sqlite`)
}
