import type { Page } from '@playwright/test'

/**
 * Onde o trecho começa e termina na janela, depois de rolar até ele e de a página parar: a entrada da tela
 * e uma mudança de tamanho movem o texto. O trecho pode ocupar mais de uma linha.
 */
export async function placeOf(window: Page, quote: string): Promise<{ x: number; y: number; right: number; endY: number }> {
  await window.getByRole('list', { name: 'Partes' }).waitFor()
  return window.evaluate(`(async () => {
    const quote = ${JSON.stringify(quote)}
    const walker = document.createTreeWalker(document.querySelector('ol[aria-label=Partes]'), NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const start = walker.currentNode.data.indexOf(quote)
      if (start === -1) continue
      const range = document.createRange()
      range.setStart(walker.currentNode, start)
      range.setEnd(walker.currentNode, start + quote.length)
      const visible = range.getBoundingClientRect()
      if (visible.top < 100 || visible.bottom > innerHeight - 150) scrollBy(0, visible.top - innerHeight / 2)
      const place = () => {
        const lines = [...range.getClientRects()].filter(({ width }) => width > 0)
        const [first, last] = [lines[0], lines.at(-1)]
        return { x: first.left, y: first.top + first.height / 2, right: last.right, endY: last.top + last.height / 2 }
      }
      let [current, still] = [place(), 0]
      while (still < 10) {
        await new Promise((done) => requestAnimationFrame(done))
        const next = place()
        still = JSON.stringify(next) === JSON.stringify(current) ? still + 1 : 0
        current = next
      }
      return current
    }
    throw new Error('Trecho ausente: ' + quote)
  })()`)
}

export async function drag(window: Page, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
  await window.mouse.move(from.x, from.y)
  await window.mouse.down()
  await window.mouse.move(to.x, to.y, { steps: 5 })
  await window.mouse.up()
}

/**
 * Seleciona o trecho com o mouse. Com várias janelas abertas, o Chromium às vezes para de estender a seleção no
 * meio do arraste: ela é conferida antes de soltar, e só o arraste se repete.
 */
export async function select(window: Page, quote: string): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { x, y, right, endY } = await placeOf(window, quote)
    await window.mouse.move(x + 1, y)
    await window.mouse.down()
    await window.mouse.move(right - 1, endY, { steps: 5 })
    if ((await window.evaluate('String(getSelection())')) === quote) return window.mouse.up()
    // Solta fora do texto e sem seleção, para o app não receber o trecho incompleto.
    await window.evaluate('getSelection().removeAllRanges()')
    await window.mouse.move(1, 1)
    await window.mouse.up()
  }
  throw new Error(`O arraste não selecionou “${quote}”`)
}
