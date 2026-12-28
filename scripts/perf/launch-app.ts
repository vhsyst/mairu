import { writeFileSync } from 'node:fs'
import { app } from 'electron'
import { buildDailyQueue } from '../../src/domain/review/daily-queue.ts'
import { studyDayOf } from '../../src/domain/review/study-day.ts'

// Entrada do Electron nas medições: abre o app compilado e, com a janela carregada, o vault de teste.

export interface LaunchRequest {
  vault: string
  /** Pasta em que fica o índice. */
  dataFolder: string
  userData: string
  output: string
  now: number
}

export interface OpenResult {
  changedFiles: number
  scheduledCards: number
  problems: number
  dueToday: number
  reviewAgain: number
  newCards: number
  /** `blocked` é a maior pausa do processo principal, que trava a janela. */
  ms: { sync: number; queue: number; total: number; blocked: number }
}

export interface LaunchResult {
  /** Instantes do relógio, para comparar com o início do processo. */
  windowLoadedAt: number
  vaultOpenedAt: number
  vault: OpenResult
}

const compiled = (name: string) => new URL(`../../out/main/${name}.js`, import.meta.url).href

const request = JSON.parse(process.env['MAIRU_PERF_REQUEST'] ?? '') as LaunchRequest
app.setPath('userData', request.userData)

/** Abre o vault e busca o que a tela inicial precisa. */
async function openVault(): Promise<OpenResult> {
  const { createVaultIndex } = (await import(compiled('vault-index'))) as typeof import('../../src/main/vault-index')
  const start = performance.now()
  let blocked = 0
  let last = start
  const timer = setInterval(() => {
    const now = performance.now()
    blocked = Math.max(blocked, now - last)
    last = now
  }, 5)

  const index = createVaultIndex(request.dataFolder, request.vault)
  const result = await index.sync()
  if (result.status !== 'ready') throw new Error(`O vault não abriu: ${result.problem.reason}`)
  const synced = performance.now()
  clearInterval(timer)

  const { dayStart, newPerDay } = result.vault.value.review
  const today = studyDayOf(new Date(request.now).toISOString(), dayStart)
  const queue = buildDailyQueue(index.cards(), { today, newPerDay })
  const problems = index.problems().length
  const end = performance.now()
  await index.close()
  return {
    changedFiles: result.changedFiles,
    scheduledCards: result.scheduledCards,
    problems,
    dueToday: queue.due.length,
    reviewAgain: queue.reviewAgain.length,
    newCards: queue.new.length,
    ms: { sync: synced - start, queue: end - synced, total: end - start, blocked },
  }
}

app.once('browser-window-created', (_event, window) => {
  window.webContents.once('did-finish-load', async () => {
    try {
      const windowLoadedAt = Date.now()
      const vault = await openVault()
      const result: LaunchResult = { windowLoadedAt, vaultOpenedAt: Date.now(), vault }
      writeFileSync(request.output, JSON.stringify(result))
      app.exit(0)
    } catch (error) {
      console.error(error)
      app.exit(1)
    }
  })
})

await import(compiled('index'))
