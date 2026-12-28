import { isAbsolute } from 'node:path'
import type { RecentVaultsPort } from '../../application/ports'
import { addRecentVault, removeRecentVault, type RecentVault } from '../../domain/vaults/recent-vaults'
import { pathKeyOf } from '../index/index-path'
import { isObject } from '../vault/json'
import { createWriteQueue } from '../vault/write-queue'
import { AppDataFile } from './app-data-file'

/** A lista de vaults recentes, na pasta de dados do app. */
export class RecentVaultsFile implements RecentVaultsPort {
  readonly #file: AppDataFile<RecentVault[]>
  readonly #inOrder = createWriteQueue()

  constructor(dataFolder: string) {
    this.#file = new AppDataFile(dataFolder, 'recent-vaults.json', parseVaults)
  }

  list(): Promise<RecentVault[]> {
    return this.#inOrder(async () => (await this.#file.read()) ?? [])
  }

  add(vault: RecentVault): Promise<void> {
    return this.#update((vaults) => addRecentVault(vaults, vault, pathKeyOf))
  }

  remove(path: string): Promise<void> {
    return this.#update((vaults) => removeRecentVault(vaults, path, pathKeyOf))
  }

  #update(change: (vaults: RecentVault[]) => RecentVault[]): Promise<void> {
    return this.#inOrder(async () => this.#file.write(change((await this.#file.read()) ?? [])))
  }
}

function parseVaults(json: unknown): RecentVault[] | null {
  return Array.isArray(json) && json.every(isRecentVault) ? json : null
}

function isRecentVault(value: unknown): value is RecentVault {
  if (!isObject(value)) return false
  const { path, name } = value
  return typeof path === 'string' && isAbsolute(path) && typeof name === 'string'
}
