import { writeFileSync } from 'node:fs'
import { app } from 'electron'
import { openVault, type OpenResult } from './open-vault.ts'

// Entrada do Electron nas medições: abre o app compilado e, com a janela carregada, o vault de teste.

export interface LaunchRequest {
  vault: string
  index: string
  userData: string
  output: string
  now: number
}

export interface LaunchResult {
  /** Instantes do relógio, para comparar com o início do processo. */
  windowLoadedAt: number
  vaultOpenedAt: number
  vault: OpenResult
}

const request = JSON.parse(process.env['MAIRU_PERF_REQUEST'] ?? '') as LaunchRequest
app.setPath('userData', request.userData)

app.once('browser-window-created', (_event, window) => {
  window.webContents.once('did-finish-load', async () => {
    try {
      const windowLoadedAt = Date.now()
      const vault = await openVault(request.vault, request.index, new Date(request.now))
      const result: LaunchResult = { windowLoadedAt, vaultOpenedAt: Date.now(), vault }
      writeFileSync(request.output, JSON.stringify(result))
      app.exit(0)
    } catch (error) {
      console.error(error)
      app.exit(1)
    }
  })
})

await import(new URL('../../out/main/index.js', import.meta.url).href)
