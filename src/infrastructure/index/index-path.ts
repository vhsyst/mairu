import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'

/** Arquivo do índice de um vault, na pasta de dados do app e nunca dentro do vault. */
export function indexPathOf(dataFolder: string, vaultRoot: string): string {
  const root = resolve(vaultRoot)
  // No Windows, a mesma pasta pode ser escrita com maiúsculas ou minúsculas.
  const key = process.platform === 'win32' ? root.toLowerCase() : root
  const hash = createHash('sha256').update(key).digest('hex').slice(0, 16)
  return join(dataFolder, 'indexes', `${hash}.sqlite`)
}
