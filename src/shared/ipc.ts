export const IPC_CHANNELS = {
  getSqliteVersion: 'system:get-sqlite-version',
} as const

/** O que a tela enxerga em `window.mairu`. */
export interface MairuApi {
  system: {
    getSqliteVersion(): Promise<string>
  }
}
