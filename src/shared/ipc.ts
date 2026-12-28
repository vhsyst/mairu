export const IPC_CHANNELS = {
  getSqliteVersion: 'system:get-sqlite-version',
  getTestAudioUrl: 'audio-test:get-url',
} as const

/** O que a tela enxerga em `window.mairu`. */
export interface MairuApi {
  system: {
    getSqliteVersion(): Promise<string>
  }
  /** Descartável: prova técnica da T-02. */
  audioTest: {
    getUrl(): Promise<string | null>
  }
}
