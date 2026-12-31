import { createHash } from 'node:crypto'
import { rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

/** No Windows, a mesma pasta pode ser escrita com maiúsculas ou minúsculas. */
export function pathKeyOf(path: string): string {
  const full = resolve(path)
  return process.platform === 'win32' ? full.toLowerCase() : full
}

/** Arquivo do índice de um vault, na pasta de dados do app e nunca dentro do vault. */
export function indexPathOf(dataFolder: string, vaultRoot: string): string {
  return `${baseOf(dataFolder, vaultRoot)}-2.sqlite`
}

/**
 * Apaga o índice das versões até a 0.1.0, que ninguém mais usa. O nome mudou com a tabela da busca: essas
 * versões não conseguem apagá-la, e quem voltasse para uma delas não abriria mais o vault.
 */
export function removeOldIndex(dataFolder: string, vaultRoot: string): void {
  for (const suffix of ['', '-wal', '-shm']) rmSync(`${baseOf(dataFolder, vaultRoot)}.sqlite${suffix}`, { force: true })
}

function baseOf(dataFolder: string, vaultRoot: string): string {
  const hash = createHash('sha256').update(pathKeyOf(vaultRoot)).digest('hex').slice(0, 16)
  return join(dataFolder, 'indexes', hash)
}
