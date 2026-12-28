export const IPC_CHANNELS = {
  getSqliteVersion: 'system:get-sqlite-version',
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

/** O que a tela enxerga em `window.mairu`. */
export interface MairuApi {
  system: {
    getSqliteVersion(): Promise<string>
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
