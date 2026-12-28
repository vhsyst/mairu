import { createId } from '../vault/create-id'
import { isId } from '../vault/fields'
import { isObject } from '../vault/json'
import { AppDataFile } from './app-data-file'

/** Um id por nome de computador. */
interface Installation {
  ids: Record<string, string>
}

/**
 * O id desta instalação, que dá nome ao arquivo dela no histórico. Duas máquinas com o mesmo id
 * causariam conflito no git. Por isso ele vale só para um computador: se a pasta de dados for copiada
 * para outro, com outro nome, o app cria um id novo.
 */
export async function loadInstallationId(dataFolder: string, computer: string): Promise<string> {
  const file = new AppDataFile(dataFolder, 'installation.json', parseInstallation)
  const ids = new Map(Object.entries((await file.read())?.ids ?? {}))
  const known = ids.get(computer)
  if (known !== undefined) return known

  const id = createId()
  await file.write({ ids: Object.fromEntries(ids.set(computer, id)) })
  return id
}

function parseInstallation(json: unknown): Installation | null {
  const ids = isObject(json) ? json['ids'] : null
  return isObject(ids) && Object.values(ids).every(isId) ? { ids: ids as Installation['ids'] } : null
}
