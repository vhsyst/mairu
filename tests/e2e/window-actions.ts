import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'

/** Só com Tab e Enter, como quem não usa o mouse (RNF-08). */
export async function press(window: Page, name: string, role: 'button' | 'link' = 'button'): Promise<void> {
  const target = window.getByRole(role, { name, exact: true })
  await expect(target).toBeEnabled()
  for (let step = 0; step < 40; step++) {
    if ((await target.and(window.locator(':focus')).count()) > 0) return window.keyboard.press('Enter')
    await window.keyboard.press('Tab')
  }
  throw new Error(`O Tab não chega a “${name}”`)
}

/** Guarda uma imagem da tela, só quando `MAIRU_SCREENSHOTS` aponta uma pasta. */
export async function screenshot(window: Page, name: string, fullPage = false): Promise<void> {
  const folder = process.env['MAIRU_SCREENSHOTS']
  if (folder) await window.screenshot({ path: join(folder, `${name}.png`), fullPage })
}

/** A foto só depois da animação de entrada. */
export async function settled(window: Page, name: string): Promise<void> {
  await window.evaluate(`Promise.all(
    [...document.querySelectorAll('[popover], dialog')].flatMap((box) => box.getAnimations()).map(({ finished }) => finished),
  ).then(() => undefined)`)
  await screenshot(window, name)
}
