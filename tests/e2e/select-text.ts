import type { Page } from '@playwright/test'

/** Onde o trecho está na janela, depois de rolar até ele. */
export async function placeOf(window: Page, quote: string): Promise<{ x: number; y: number; right: number }> {
  return window.evaluate(`(() => {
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
      const { left, right, top, height } = range.getBoundingClientRect()
      return { x: left, y: top + height / 2, right }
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

export async function select(window: Page, quote: string): Promise<void> {
  const { x, y, right } = await placeOf(window, quote)
  await drag(window, { x: x + 1, y }, { x: right - 1, y })
}
