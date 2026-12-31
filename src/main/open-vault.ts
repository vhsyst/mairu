import { basename } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import type { AudioFilesPort, BackupProgress, BackupsPort, HistoryPort, RecentVaultsPort, VaultFilesPort, VaultIndexPort } from '../application/ports'
import { type BackupInput, backUpVault, checkBackup } from '../application/backups/back-up-vault'
import type { ReviewLimits } from '../application/review/show-review'
import { createVault } from '../application/vaults/create-vault'
import { openVault, type OpenVaultResult, rebuildVaultIndex, refreshVault } from '../application/vaults/open-vault'
import { loadInstallationId } from '../infrastructure/app-data/installation-id'
import { RecentVaultsFile } from '../infrastructure/app-data/recent-vaults-file'
import { AudioFiles } from '../infrastructure/audio/audio-files'
import { backupsFolderOf, isInsideBackups, type RunBackupTask, VaultBackups } from '../infrastructure/backups/vault-backups'
import { pathKeyOf } from '../infrastructure/index/index-path'
import { createId } from '../infrastructure/vault/create-id'
import { HistoryFiles } from '../infrastructure/vault/history-files'
import { type MoveToTrash, VaultFiles } from '../infrastructure/vault/vault-files'
import { VaultFolder } from '../infrastructure/vault/vault-folder'
import { createWriteQueue } from '../infrastructure/vault/write-queue'
import type { BackupState, CreateVaultOutcome, VaultOpenFailure, VaultsState, VaultSummary } from '../shared/ipc'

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
  /** A versão do app. */
  version: string
  createIndex: (dataFolder: string, root: string) => VaultIndexPort
  /** Copia e apaga as cópias de segurança. */
  runBackup: RunBackupTask
  /** A lixeira do sistema. */
  moveToTrash: MoveToTrash
  onChange: (state: VaultsState) => void
  /** Só para os testes: quanto a cópia espera antes de ir para o disco. */
  backupSettleMs?: number
  /** O relógio, que os testes trocam. */
  now?: () => Date
}

/** Guarda qual vault está aberto e o que a tela precisa saber sobre os vaults. */
export class OpenVault {
  readonly #options: OpenVaultOptions
  readonly #recentVaults: RecentVaultsPort
  /** Abrir, trocar e atualizar nunca acontecem juntos. */
  readonly #inOrder = createWriteQueue()
  /** As cópias em andamento, por vault. Uma segunda do mesmo vault apagaria a primeira, ainda incompleta. */
  readonly #runningBackups = new Map<string, RunningBackup>()
  #parts: OpenVaultParts | null = null
  #backups: VaultBackups | null = null
  #refreshWaiting = false
  #rebuilding: Promise<boolean> | null = null
  #state: VaultsState = {
    current: null,
    opening: null,
    progress: null,
    problem: null,
    recent: [],
    backup: null,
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
      if (await isInsideBackups(this.#options.dataFolder, path)) {
        // O app gravaria na cópia, e a limpeza a apagaria depois.
        this.#change({ opening: null, problem: { ...opening, reason: 'backup-copy', detail: null } })
        return
      }
      const { dataFolder, computer, createIndex, runBackup, backupSettleMs, moveToTrash } = this.#options
      const index = createIndex(dataFolder, path)
      const files = new VaultFiles(path, createId, moveToTrash)
      const audio = new AudioFiles(path, moveToTrash)
      let backups: VaultBackups | null = null
      let backup: BackupState | null = null
      const result = await settle(async () => {
        const history = new HistoryFiles(path, await loadInstallationId(dataFolder, computer))
        const deps = {
          files,
          folder: new VaultFolder(path),
          index,
          recentVaults: this.#recentVaults,
          closeCurrent: () => this.#close(),
          beforeReading: async (vault: OpenedVault) => {
            backups = new VaultBackups(dataFolder, path, vault, runBackup, backupSettleMs)
            backup = await this.#backUpBeforeReading(path, backups, vault.review.dayStart)
            this.#change({ progress: null })
          },
        }
        const opened = await openVault(deps, { path, onProgress: (progress) => this.#change({ progress }) })
        if (opened.status === 'ready') {
          const recent = await this.#recentVaults.list()
          this.#parts = { root: path, files, history, index, audio, reviewLimits: opened.vault.review }
          this.#backups = backups
          this.#change({ recent, backup })
        }
        return opened
      })

      if (result.status === 'ready') {
        this.#change({ current: { path, name: result.vault.name }, opening: null, progress: null })
        void this.#backUpInBackground()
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

  /** Lê o vault inteiro de novo (RF-53). `false` se não conseguir. Um segundo pedido espera o primeiro. */
  rebuildIndex(): Promise<boolean> {
    this.#rebuilding ??= this.#inOrder(() => this.#rebuild()).finally(() => (this.#rebuilding = null))
    return this.#rebuilding
  }

  /** Só tira da lista (RN-53). O vault aberto continua nela, porque é o que será reaberto. */
  async removeRecent(path: string): Promise<void> {
    if (this.#parts && pathKeyOf(this.#parts.root) === pathKeyOf(path)) return
    await this.#recentVaults.remove(path)
    this.#change({ recent: await this.#recentVaults.list() })
  }

  /** Onde ficam as cópias do vault aberto, ou as de todos. A pasta pode ainda não existir. */
  async backupsFolder(which: 'current' | 'all'): Promise<string> {
    if (which === 'current' && this.#backups) return this.#backups.folder()
    return backupsFolderOf(this.#options.dataFolder)
  }

  dismissProblem(): void {
    this.#change({ problem: null })
  }

  async #refresh(): Promise<void> {
    const parts = this.#parts
    const current = this.#state.current
    if (!parts || !current) return
    const deps = { folder: new VaultFolder(parts.root), index: parts.index }
    await this.#apply(
      parts,
      current,
      await settle(() => refreshVault(deps, (progress) => this.#change({ progress }))),
    )
  }

  async #rebuild(): Promise<boolean> {
    const parts = this.#parts
    const current = this.#state.current
    if (!parts || !current) return false
    const deps = { folder: new VaultFolder(parts.root), index: parts.index }
    const result = await settle(() => rebuildVaultIndex(deps, (progress) => this.#change({ progress })))
    if (result.status === 'unexpected') {
      // O índice anterior costuma continuar inteiro. Se não, a atualização o refaz ou fecha o vault com um aviso.
      this.#change({ progress: null })
      await this.#refresh()
      return false
    }
    await this.#apply(parts, current, result)
    return result.status === 'ready'
  }

  /** O que muda no app depois de ler o vault aberto. */
  async #apply(parts: OpenVaultParts, current: VaultSummary, result: OpenVaultResult | Failure): Promise<void> {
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
    void this.#backUpInBackground()
  }

  /** Só a cópia que não pode esperar: a de antes de esta versão ler o vault (RN-87). Nunca lança um erro. */
  async #backUpBeforeReading(root: string, backups: BackupsPort, dayStart: string): Promise<BackupState> {
    let lastAt: string | null = null
    try {
      const check = await checkBackup(backups, this.#backupInput(dayStart))
      lastAt = check.lastAt
      if (check.plan !== 'before-opening') return { lastAt, failure: null }
      const { copied } = this.#backUp(root, backups, dayStart, (progress) => {
        // Se a cópia de antes continua, o aviso só vale enquanto este vault está abrindo.
        if (this.#state.opening) this.#change({ progress: { phase: 'copying', ...progress } })
      })
      await copied
      return { lastAt, failure: null }
    } catch (error) {
      return { lastAt, failure: describeBackupFailure(error) }
    }
  }

  /** A cópia do dia, sem atrasar a abertura nem as ações. Também vale para um app que fica aberto por dias. */
  async #backUpInBackground(): Promise<void> {
    const [parts, backups] = [this.#parts, this.#backups]
    // Depois de uma falha, tentar a cada volta à janela repetiria um trabalho pesado.
    if (!parts || !backups || this.#state.backup?.failure) return
    let backup: BackupState
    try {
      backup = { lastAt: await this.#backUp(parts.root, backups, parts.reviewLimits.dayStart).done, failure: null }
    } catch (error) {
      backup = { lastAt: this.#state.backup?.lastAt ?? null, failure: describeBackupFailure(error) }
    }
    // Outro vault pode ter sido aberto enquanto isso.
    if (this.#parts === parts && !isDeepStrictEqual(backup, this.#state.backup)) this.#change({ backup })
  }

  /** A cópia que falta, ou a que já está em andamento para este vault. */
  #backUp(
    root: string,
    backups: BackupsPort,
    dayStart: string,
    onProgress?: (progress: BackupProgress) => void,
  ): RunningBackup {
    const key = pathKeyOf(root)
    const running = this.#runningBackups.get(key)
    if (running) return running

    const copied = Promise.withResolvers<void>()
    const done = backUpVault(backups, this.#backupInput(dayStart), { onProgress, onCopied: copied.resolve }).finally(
      () => this.#runningBackups.delete(key),
    )
    done.then(() => copied.resolve(), copied.reject)
    // Quem espera só uma das duas não pode deixar a falha da outra sem tratamento.
    copied.promise.catch(() => undefined)
    const backup = { copied: copied.promise, done }
    this.#runningBackups.set(key, backup)
    return backup
  }

  #backupInput(dayStart: string): BackupInput {
    return { now: (this.#options.now ?? (() => new Date()))(), version: this.#options.version, dayStart }
  }

  async #close(): Promise<void> {
    const parts = this.#parts
    this.#parts = null
    this.#backups = null
    this.#change({ current: null, backup: null })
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

interface RunningBackup {
  /** O vault já pode ser lido. */
  copied: Promise<void>
  /** A cópia está completa no disco. Devolve a data dela. */
  done: Promise<string>
}

type OpenedVault = Extract<OpenVaultResult, { status: 'ready' }>['vault']

function describeBackupFailure(error: unknown): string {
  console.error('Falha na cópia de segurança:', error)
  return error instanceof Error ? error.message : String(error)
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
