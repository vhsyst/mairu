import { createHash, randomBytes } from 'node:crypto'
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

// O antivírus do Windows pode prender o arquivo por um instante.
export const BUSY_CODES = ['EPERM', 'EACCES', 'EBUSY']
export const RETRY_DELAYS = [10, 30, 60, 100, 200, 400]

export const errorCode = (error: unknown) => (error as NodeJS.ErrnoException).code ?? 'UNKNOWN'

export const isMissing = (error: unknown) => ['ENOENT', 'ENOTDIR'].includes(errorCode(error))

export function revisionOf(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

/** Conteúdo do arquivo, ou `null` se ele não existir. */
export async function readIfExists(path: string): Promise<Buffer | null> {
  try {
    return await readFile(path)
  } catch (error) {
    if (isMissing(error)) return null
    throw error
  }
}

/**
 * Grava em um temporário e renomeia: o arquivo final está sempre inteiro (RNF-05). Só substitui se o
 * que está em disco ainda for `expected`, em que `null` significa que o arquivo não pode existir.
 */
export async function writeSafely(
  path: string,
  bytes: Uint8Array,
  expected: string | null,
): Promise<'written' | 'changed-outside'> {
  const folder = dirname(path)
  await mkdir(folder, { recursive: true })
  const temporary = `${path}.${randomBytes(4).toString('hex')}.tmp`
  try {
    const file = await open(temporary, 'wx')
    try {
      await file.writeFile(bytes)
      await file.sync()
    } finally {
      await file.close()
    }
    const replaced = await retryWhileBusy(async () => {
      const current = await readIfExists(path)
      if ((current && revisionOf(current)) !== expected) return false
      await rename(temporary, path)
      return true
    })
    if (!replaced) return 'changed-outside'
    await syncFolder(folder)
    return 'written'
  } finally {
    // Depois de renomeado, ele não existe mais, e isto não faz nada.
    await rm(temporary, { force: true }).catch(() => undefined)
  }
}

/**
 * Leva o arquivo para outro lugar, com o conteúdo intacto. Só se ele ainda for `expected` e não houver
 * nada em `to`, porque no Linux e no macOS a troca de nome apagaria o que está lá.
 */
export async function moveSafely(from: string, to: string, expected: string): Promise<'moved' | 'changed-outside'> {
  await mkdir(dirname(to), { recursive: true })
  const moved = await retryWhileBusy(async () => {
    const [current, occupant] = [await readIfExists(from), await readIfExists(to)]
    if (!current || revisionOf(current) !== expected || occupant) return false
    await rename(from, to)
    return true
  })
  if (!moved) return 'changed-outside'
  // O destino primeiro: em uma queda de energia, sobra um arquivo repetido, e não nenhum.
  await syncFolder(dirname(to))
  await syncFolder(dirname(from))
  return 'moved'
}

/**
 * Acrescenta ao fim do arquivo, sem tocar no que já existe, e só termina com os dados no disco. Só a
 * abertura é repetida: repetir a escrita poderia gravar duas vezes.
 */
export async function appendSafely(path: string, bytes: Uint8Array): Promise<void> {
  const folder = dirname(path)
  await mkdir(folder, { recursive: true })
  const file = await retryWhileBusy(() => open(path, 'a'))
  try {
    await file.writeFile(bytes)
    await file.sync()
  } finally {
    await file.close()
  }
  await syncFolder(folder)
}

export async function retryWhileBusy<T>(action: () => Promise<T>): Promise<T> {
  for (const delay of RETRY_DELAYS) {
    try {
      return await action()
    } catch (error) {
      if (!BUSY_CODES.includes(errorCode(error))) throw error
      await wait(delay)
    }
  }
  return action()
}

/** No Linux e no macOS, a troca de nome só é garantida depois de gravar a pasta. O Windows não aceita. */
export async function syncFolder(folder: string): Promise<void> {
  if (process.platform === 'win32') return
  const handle = await open(folder, 'r')
  try {
    await handle.sync()
  } finally {
    await handle.close()
  }
}
