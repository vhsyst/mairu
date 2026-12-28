import { writeFileSync } from 'node:fs'
import { app } from 'electron'
import { buildDailyQueue } from '../../src/domain/review/daily-queue.ts'
import { studyDayOf } from '../../src/domain/review/study-day.ts'
import type { MairuApi } from '../../src/shared/ipc.ts'

// Entrada do Electron nas medições: abre o app compilado e, com a janela carregada, o vault de teste.

export interface LaunchRequest {
  vault: string
  /** Pasta em que fica o índice. */
  dataFolder: string
  userData: string
  output: string
  now: number
  /** Quantos cards criar pela ponte da tela, em vez de medir a abertura. O vault precisa ser o último usado. */
  createCards?: number
  /** Quantos cards virar e responder pela tela. Vale o mesmo do `createCards`. */
  answerCards?: number
  /** Quantas vezes abrir a tela do MAR. Vale o mesmo do `createCards`. */
  openListening?: number
  /** Espera o painel ser desenhado, em vez de medir só o vault. Vale o mesmo do `createCards`. */
  showDashboard?: boolean
}

export interface AnswerResult {
  /** Do clique até o verso ser desenhado. */
  flip: number[]
  /** Do clique na nota até o próximo card ser desenhado. */
  answer: number[]
}

export interface CreateResult {
  ids: string[]
  /** Do pedido da tela até o deck chegar de novo, já com o card. */
  ms: number[]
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

/** Roda dentro da página, como se o usuário salvasse o formulário. O primeiro deck recebe os cards. */
async function createCards(count: number): Promise<CreateResult> {
  const { mairu } = globalThis as unknown as { mairu: MairuApi }
  while (!(await mairu.vaults.getState()).current) await new Promise((resolve) => setTimeout(resolve, 100))
  const [deck] = await mairu.decks.list()
  if (!deck) throw new Error('O vault não tem decks')
  const result: CreateResult = { ids: [], ms: [] }
  // O primeiro é descartado, como nas outras operações.
  for (let run = 0; run <= count; run++) {
    const start = performance.now()
    const created = await mairu.cards.create(deck.id, { front: `Card ${run}`, back: 'Verso' }, null)
    if (created.status !== 'saved') throw new Error(`O card não foi criado: ${created.status}`)
    const shown = await mairu.decks.show(deck.id)
    if (!shown?.cards.some(({ id }) => id === created.id)) throw new Error('O card não apareceu no deck')
    if (run > 0) result.ms.push(performance.now() - start)
    result.ids.push(created.id)
  }
  return result
}

/** Roda dentro da página. Do clique em “Ver sessões” até o resumo e a lista serem desenhados. */
async function openListening(count: number): Promise<number[]> {
  // Os scripts são compilados sem os tipos do navegador.
  type Element = { textContent: string; click(): void }
  const page = globalThis as unknown as {
    document: { querySelectorAll(selector: string): Iterable<Element> }
    requestAnimationFrame(callback: () => void): void
  }
  const frame = () => new Promise<void>((resolve) => page.requestAnimationFrame(resolve))
  const waitFor = async (selector: string, text: string): Promise<Element> => {
    const limit = performance.now() + 30_000
    while (performance.now() < limit) {
      for (const element of page.document.querySelectorAll(selector))
        if (element.textContent.startsWith(text)) return element
      await frame()
    }
    throw new Error(`“${text}” não apareceu`)
  }
  const result: number[] = []
  // O primeiro é descartado, como nas outras operações.
  for (let run = 0; run <= count; run++) {
    const button = await waitFor('button', 'Ver sessões')
    for (let settled = 0; settled < 5; settled++) await frame()
    const start = performance.now()
    button.click()
    await waitFor('h2', 'Este mês')
    // O quadro seguinte só começa depois de este ser desenhado.
    await frame()
    if (run > 0) result.push(performance.now() - start)
    ;(await waitFor('button', 'Início')).click()
  }
  return result
}

/** Roda dentro da página. Devolve o instante em que o painel ficou completo na tela. */
async function showDashboard(): Promise<number> {
  // Os scripts são compilados sem os tipos do navegador.
  const page = globalThis as unknown as {
    document: { querySelectorAll(selector: string): Iterable<{ textContent: string }> }
    requestAnimationFrame(callback: () => void): void
  }
  const frame = () => new Promise<void>((resolve) => page.requestAnimationFrame(resolve))
  const limit = performance.now() + 120_000
  while (performance.now() < limit) {
    const titles = [...page.document.querySelectorAll('h2')].map(({ textContent }) => textContent)
    // São os dois blocos que esperam dados do vault.
    if (titles.includes('Deck do dia') && titles.includes('MAR')) {
      // O quadro seguinte só começa depois de este ser desenhado.
      await frame()
      return Date.now()
    }
    await frame()
  }
  throw new Error('O painel não apareceu')
}

/** Roda dentro da página e usa os botões de verdade. */
async function answerCards(count: number): Promise<AnswerResult> {
  // Os scripts são compilados sem os tipos do navegador.
  type Button = { textContent: string; click(): void }
  const page = globalThis as unknown as {
    document: { querySelectorAll(selector: string): Iterable<Button> }
    requestAnimationFrame(callback: () => void): void
  }
  const frame = () => new Promise<void>((resolve) => page.requestAnimationFrame(resolve))
  const waitFor = async (text: string): Promise<Button> => {
    const limit = performance.now() + 30_000
    while (performance.now() < limit) {
      for (const button of page.document.querySelectorAll('button')) if (button.textContent.startsWith(text)) return button
      await frame()
    }
    throw new Error(`O botão “${text}” não apareceu`)
  }
  const clickAndWait = async (text: string, next: string): Promise<number> => {
    const button = await waitFor(text)
    // Deixa terminar o que ficou da ação anterior.
    for (let count = 0; count < 5; count++) await frame()
    const start = performance.now()
    button.click()
    await waitFor(next)
    // O quadro seguinte só começa depois de este ser desenhado.
    await frame()
    return performance.now() - start
  }

  await clickAndWait('Revisar agora', 'Mostrar verso')
  const result: AnswerResult = { flip: [], answer: [] }
  // O primeiro é descartado, como nas outras operações.
  for (let run = 0; run <= count; run++) {
    const flip = await clickAndWait('Mostrar verso', 'Moderado')
    const answer = await clickAndWait('Moderado', 'Mostrar verso')
    if (run === 0) continue
    result.flip.push(flip)
    result.answer.push(answer)
  }
  return result
}

app.once('browser-window-created', (_event, window) => {
  window.webContents.once('did-finish-load', async () => {
    try {
      const windowLoadedAt = Date.now()
      if (request.createCards) {
        const script = `(${createCards.toString()})(${request.createCards})`
        const created = (await window.webContents.executeJavaScript(script)) as CreateResult
        writeFileSync(request.output, JSON.stringify(created))
        return app.exit(0)
      }
      if (request.answerCards) {
        const script = `(${answerCards.toString()})(${request.answerCards})`
        writeFileSync(request.output, JSON.stringify(await window.webContents.executeJavaScript(script)))
        return app.exit(0)
      }
      if (request.openListening) {
        const script = `(${openListening.toString()})(${request.openListening})`
        writeFileSync(request.output, JSON.stringify(await window.webContents.executeJavaScript(script)))
        return app.exit(0)
      }
      if (request.showDashboard) {
        const script = `(${showDashboard.toString()})()`
        writeFileSync(request.output, JSON.stringify(await window.webContents.executeJavaScript(script)))
        return app.exit(0)
      }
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
