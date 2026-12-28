export const IPC_CHANNELS = {
  getVaultsState: 'vaults:get-state',
  vaultsStateChanged: 'vaults:state-changed',
  chooseNewVaultFolder: 'vaults:choose-new-folder',
  createVault: 'vaults:create',
  openVaultFolder: 'vaults:open-folder',
  openVault: 'vaults:open',
  removeRecentVault: 'vaults:remove-recent',
  dismissVaultProblem: 'vaults:dismiss-problem',
  getTestAudioUrl: 'audio-test:get-url',
  isHighlightTestEnabled: 'highlight-test:is-enabled',
  createTestHighlight: 'highlight-test:create',
  locateTestHighlight: 'highlight-test:locate',
} as const

/** Posições no texto renderizado. `end` não entra no trecho. */
export interface TextRange {
  start: number
  end: number
}

export interface HighlightAnchor {
  quote: string
  before: string
  after: string
  position: number
}

export interface VaultSummary {
  path: string
  name: string
}

export interface VaultProgress {
  phase: 'reading' | 'scheduling'
  done: number
  total: number
}

export type VaultOpenFailure =
  | 'folder-missing'
  | 'not-a-vault'
  | 'git-conflict'
  | 'newer-format'
  | 'invalid-settings'
  | 'unreadable'
  | 'unexpected'

export interface VaultOpenProblem extends VaultSummary {
  reason: VaultOpenFailure
  /** Campo do `mairu.json` ou código do erro, quando ajuda. */
  detail: string | null
}

export interface VaultsState {
  /** O vault aberto. Só um por vez (RN-46). */
  current: VaultSummary | null
  opening: VaultSummary | null
  /** Andamento da leitura, ao abrir ou ao buscar mudanças feitas por fora. */
  progress: VaultProgress | null
  /** A última falha ao abrir. */
  problem: VaultOpenProblem | null
  /** O último usado primeiro. */
  recent: VaultSummary[]
}

export type CreateVaultOutcome =
  | { status: 'created' }
  | { status: 'refused'; reason: 'empty-name' | 'folder-missing' | 'folder-occupied' | 'already-a-vault' }

/** O que a tela enxerga em `window.mairu`. */
export interface MairuApi {
  vaults: {
    getState(): Promise<VaultsState>
    /** Devolve a função que cancela o aviso. */
    onStateChanged(listener: (state: VaultsState) => void): () => void
    /** Pergunta onde criar o vault. `null` se o usuário cancelar. */
    chooseNewFolder(): Promise<string | null>
    /** Cria na última pasta escolhida e abre. */
    create(name: string): Promise<CreateVaultOutcome>
    /** Pergunta a pasta e a abre. */
    openFolder(): Promise<void>
    /** Abre um vault recente ou tenta de novo o que falhou. */
    open(path: string): Promise<void>
    /** Só tira da lista (RN-53). */
    removeRecent(path: string): Promise<void>
    dismissProblem(): Promise<void>
  }
  /** Descartável: prova técnica da T-02. */
  audioTest: {
    getUrl(): Promise<string | null>
  }
  /** Descartável: prova técnica da T-03. */
  highlightTest: {
    isEnabled(): Promise<boolean>
    create(text: string, range: TextRange): Promise<HighlightAnchor | null>
    locate(text: string, anchor: HighlightAnchor): Promise<TextRange | null>
  }
}
