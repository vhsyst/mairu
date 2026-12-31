import type { Vault } from '../../domain/vaults/vault'
import type {
  ProblemReason,
  RecentVaultsPort,
  SyncProgress,
  SyncResult,
  VaultFilesPort,
  VaultFolderPort,
  VaultIndexPort,
  VaultProblem,
} from '../ports'

export type OpenVaultResult =
  | {
      status: 'ready'
      vault: Vault
      /** Quantos arquivos foram lidos de novo ou saíram do vault. */
      changedFiles: number
    }
  | { status: 'problem'; reason: ProblemReason | 'folder-missing'; detail: string | null }

export interface OpenVaultDeps {
  files: Pick<VaultFilesPort, 'readVault'>
  folder: VaultFolderPort
  index: Pick<VaultIndexPort, 'sync'>
  recentVaults: RecentVaultsPort
  /** Fecha o vault aberto, se houver: só um fica aberto por vez (RN-46). */
  closeCurrent: () => Promise<void>
  /** A cópia de segurança que vem antes de uma versão nova ler o vault (RN-87). Uma falha nela não é lançada. */
  beforeReading: (vault: Vault) => Promise<void>
}

/** Abre um vault e o põe no topo dos recentes. O atual só é fechado se o novo puder ser lido. */
export async function openVault(
  deps: OpenVaultDeps,
  input: { path: string; onProgress?: (progress: SyncProgress) => void },
): Promise<OpenVaultResult> {
  const checked = await deps.files.readVault()
  if (checked.status === 'problem') return explain(deps.folder, checked.problem)

  await deps.closeCurrent()
  await deps.beforeReading(checked.vault.value)
  const result = await refreshVault(deps, input.onProgress)
  if (result.status === 'ready') await deps.recentVaults.add({ path: input.path, name: result.vault.name })
  return result
}

/** Lê o que mudou por fora no vault aberto, como depois de um `git pull` (RF-51). */
export async function refreshVault(
  deps: Pick<OpenVaultDeps, 'folder' | 'index'>,
  onProgress?: (progress: SyncProgress) => void,
): Promise<OpenVaultResult> {
  return toResult(deps.folder, await deps.index.sync(onProgress))
}

/** Descarta o índice e lê o vault inteiro de novo (RF-53). Nenhum arquivo do vault muda (RN-48). */
export async function rebuildVaultIndex(
  deps: { folder: VaultFolderPort; index: Pick<VaultIndexPort, 'rebuild'> },
  onProgress?: (progress: SyncProgress) => void,
): Promise<OpenVaultResult> {
  return toResult(deps.folder, await deps.index.rebuild(onProgress))
}

async function toResult(folder: VaultFolderPort, result: SyncResult): Promise<OpenVaultResult> {
  if (result.status === 'problem') return explain(folder, result.problem)
  return { status: 'ready', vault: result.vault.value, changedFiles: result.changedFiles }
}

/** Sem o `mairu.json`, pode ser que a pasta inteira tenha sumido, como em um pendrive desconectado. */
async function explain(folder: VaultFolderPort, problem: VaultProblem): Promise<OpenVaultResult> {
  const missing = problem.reason === 'missing' && (await folder.state()) === 'missing'
  return { status: 'problem', reason: missing ? 'folder-missing' : problem.reason, detail: problem.detail }
}
