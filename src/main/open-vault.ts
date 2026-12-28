import { basename } from 'node:path'
import type { AudioFilesPort, HistoryPort, RecentVaultsPort, VaultFilesPort, VaultIndexPort } from '../application/ports'
import type { ReviewLimits } from '../application/review/show-review'
import { createVault } from '../application/vaults/create-vault'
import { openVault, type OpenVaultResult, refreshVault } from '../application/vaults/open-vault'
import { loadInstallationId } from '../infrastructure/app-data/installation-id'
import { RecentVaultsFile } from '../infrastructure/app-data/recent-vaults-file'
import { AudioFiles } from '../infrastructure/audio/audio-files'
import { pathKeyOf } from '../infrastructure/index/index-path'
import { createId } from '../infrastructure/vault/create-id'
import { HistoryFiles } from '../infrastructure/vault/history-files'
import { type MoveToTrash, VaultFiles } from '../infrastructure/vault/vault-files'
import { VaultFolder } from '../infrastructure/vault/vault-folder'
import { createWriteQueue } from '../infrastructure/vault/write-queue'
import type { CreateVaultOutcome, VaultOpenFailure, VaultsState } from '../shared/ipc'

/** As peças do vault aberto, para as ações das telas. */
export interface OpenVaultParts {
  root: string
  files: VaultFilesPort
  history: HistoryPort
  index: VaultIndexPort
  audio: AudioFilesPort
  /** Lidas do `mairu.json` a cada atualização. */
  reviewLimits: ReviewLimits
}

export interface VaultActionDeps extends OpenVaultParts {
  /** Lê o que mudou por fora. `false` se o vault deixou de estar aberto. */
  sync: () => Promise<boolean>
}

export interface OpenVaultOptions {
  dataFolder: string
  /** Nome desta máquina, que identifica a instalação. */
  computer: string
  createIndex: (dataFolder: string, root: string) => VaultIndexPort
  /** A lixeira do sistema. */
  moveToTrash: MoveToTrash
  onChange: (state: VaultsState) => void
}

/** Guarda qual vault está aberto e o que a tela precisa saber sobre os vaults. */
export class OpenVault {
  readonly #options: OpenVaultOptions
  readonly #recentVaults: RecentVaultsPort
  /** Abrir, trocar e atualizar nunca acontecem juntos. */
  readonly #inOrder = createWriteQueue()
  #parts: OpenVaultParts | null = null
  #refreshWaiting = false
  #state: VaultsState = {
    current: null,
    opening: null,
    progress: null,
    problem: null,
    recent: [],
    contentVersion: 0,
  }

  constructor(options: OpenVaultOptions) {
    this.#options = options
    this.#recentVaults = new RecentVaultsFile(options.dataFolder)
  }

  get state(): VaultsState {
    return this.#state
  }

  get parts(): OpenVaultParts | null {
    return this.#parts
  }

  /** Lê os recentes e começa a reabrir o último usado (RN-46). Não espera ele abrir. */
  async start(): Promise<void> {
    const recent = await this.#recentVaults.list()
    this.#change({ recent })
    if (recent[0]) void this.open(recent[0].path)
  }

  async create(root: string, name: string): Promise<CreateVaultOutcome> {
    const files = new VaultFiles(root)
    const result = await createVault({ files, folder: new VaultFolder(root), newId: createId }, { name })
    if (result.status === 'created') await this.open(root)
    return result
  }

  open(path: string): Promise<void> {
    // Já aqui, e não na vez dele na fila, para a tela não mostrar outra coisa antes.
    const known = this.#state.recent.find((vault) => pathKeyOf(vault.path) === pathKeyOf(path))
    const opening = { path, name: known?.name ?? basename(path) }
    this.#change({ opening, progress: null, problem: null })

    return this.#inOrder(async () => {
      if (this.#parts && pathKeyOf(this.#parts.root) === pathKeyOf(path)) {
        this.#change({ opening: null })
        return this.#refresh()
      }
      this.#change({ opening })
      const { dataFolder, computer, createIndex, moveToTrash } = this.#options
      const index = createIndex(dataFolder, path)
      const files = new VaultFiles(path, createId, moveToTrash)
      const audio = new AudioFiles(path, moveToTrash)
      const result = await settle(async () => {
        const history = new HistoryFiles(path, await loadInstallationId(dataFolder, computer))
        const deps = {
          files,
          folder: new VaultFolder(path),
          index,
          recentVaults: this.#recentVaults,
          closeCurrent: () => this.#close(),
        }
        const opened = await openVault(deps, { path, onProgress: (progress) => this.#change({ progress }) })
        if (opened.status === 'ready') {
          const recent = await this.#recentVaults.list()
          this.#parts = { root: path, files, history, index, audio, reviewLimits: opened.vault.review }
          this.#change({ recent })
        }
        return opened
      })

      if (result.status === 'ready') {
        this.#change({ current: { path, name: result.vault.name }, opening: null, progress: null })
      } else {
        await index.close()
        this.#change({ opening: null, progress: null, problem: { ...opening, ...describe(result) } })
      }
    })
  }

  /** Executa uma ação que altera o vault aberto. Ele não é trocado nem fechado no meio dela. */
  run<T>(action: (deps: VaultActionDeps) => Promise<T>): Promise<T> {
    return this.#inOrder(async () => {
      const parts = this.#parts
      if (!parts) throw new Error('Nenhum vault aberto')
      const sync = async () => {
        await this.#refresh()
        return this.#parts === parts
      }
      try {
        return await action({ ...parts, sync })
      } finally {
        this.#contentChanged()
      }
    })
  }

  /** Busca mudanças feitas por fora no vault aberto (RF-51). */
  async refresh(): Promise<void> {
    // Uma atualização que ainda não começou já verá tudo o que mudou até agora.
    if (this.#refreshWaiting || !this.#parts) return
    this.#refreshWaiting = true
    await this.#inOrder(() => {
      this.#refreshWaiting = false
      return this.#refresh()
    })
  }

  /** Só tira da lista (RN-53). O vault aberto continua nela, porque é o que será reaberto. */
  async removeRecent(path: string): Promise<void> {
    if (this.#parts && pathKeyOf(this.#parts.root) === pathKeyOf(path)) return
    await this.#recentVaults.remove(path)
    this.#change({ recent: await this.#recentVaults.list() })
  }

  dismissProblem(): void {
    this.#change({ problem: null })
  }

  async #refresh(): Promise<void> {
    const parts = this.#parts
    const current = this.#state.current
    if (!parts || !current) return
    const deps = { folder: new VaultFolder(parts.root), index: parts.index }
    const result = await settle(() => refreshVault(deps, (progress) => this.#change({ progress })))
    if (result.status !== 'ready') {
      // Sem um mairu.json válido, o vault não pode continuar aberto (RN-54).
      await this.#close()
      this.#change({ progress: null, problem: { ...current, ...describe(result) } })
      return
    }
    const { name, review } = result.vault
    const { newPerDay, dayStart } = parts.reviewLimits
    const limitsChanged = review.newPerDay !== newPerDay || review.dayStart !== dayStart
    parts.reviewLimits = review
    if (name !== current.name) {
      await this.#recentVaults.add({ path: current.path, name })
      this.#change({ current: { ...current, name }, recent: await this.#recentVaults.list() })
    }
    if (this.#state.progress) this.#change({ progress: null })
    if (result.changedFiles > 0 || limitsChanged) this.#contentChanged()
  }

  async #close(): Promise<void> {
    const parts = this.#parts
    this.#parts = null
    this.#change({ current: null })
    await parts?.index.close()
  }

  #contentChanged(): void {
    this.#change({ contentVersion: this.#state.contentVersion + 1 })
  }

  #change(change: Partial<VaultsState>): void {
    this.#state = { ...this.#state, ...change }
    this.#options.onChange(this.#state)
  }
}

type Failure = { status: 'unexpected'; detail: string }

/** Uma falha do sistema, como disco cheio, vira um aviso na tela. */
async function settle(action: () => Promise<OpenVaultResult>): Promise<OpenVaultResult | Failure> {
  try {
    return await action()
  } catch (error) {
    console.error('Falha ao abrir o vault:', error)
    return { status: 'unexpected', detail: error instanceof Error ? error.message : String(error) }
  }
}

function describe(result: Exclude<OpenVaultResult, { status: 'ready' }> | Failure): {
  reason: VaultOpenFailure
  detail: string | null
} {
  if (result.status === 'unexpected') return { reason: 'unexpected', detail: result.detail }
  const { reason, detail } = result
  switch (reason) {
    case 'folder-missing':
    case 'git-conflict':
    case 'newer-format':
    case 'unreadable':
      return { reason, detail }
    case 'missing':
      return { reason: 'not-a-vault', detail }
    default:
      return { reason: 'invalid-settings', detail }
  }
}
