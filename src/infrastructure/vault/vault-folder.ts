import { readdir } from 'node:fs/promises'
import type { VaultFolderPort, VaultFolderState } from '../../application/ports'
import { isMissing } from './safe-write'
import { VAULT_FILE } from './vault-paths'

// O que um repositório recém-clonado e o Windows costumam deixar em uma pasta.
const HARMLESS = /^(?:\..*|(?:readme|licen[sc]e)(?:\.\w+)?|desktop\.ini|thumbs\.db)$/i

export class VaultFolder implements VaultFolderPort {
  readonly #root: string

  constructor(root: string) {
    this.#root = root
  }

  async state(): Promise<VaultFolderState> {
    let names: string[]
    try {
      names = await readdir(this.#root)
    } catch (error) {
      if (isMissing(error)) return 'missing'
      throw error
    }
    if (names.includes(VAULT_FILE)) return 'vault'
    return names.every((name) => HARMLESS.test(name)) ? 'free' : 'occupied'
  }
}
