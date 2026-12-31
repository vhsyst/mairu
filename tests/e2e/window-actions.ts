import { join } from 'node:path'
import { type ElectronApplication, expect, type Page } from '@playwright/test'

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

/** Abre um menu "Mais" e escolhe uma ação, só com o teclado. */
export async function choose(window: Page, menu: string, action: string): Promise<void> {
  await press(window, menu)
  const items = window.getByRole('menu', { name: menu, exact: true }).getByRole('menuitem')
  await expect(items.first()).toBeFocused()
  const target = items.filter({ hasText: action })
  for (let step = 0; step < (await items.count()); step++) {
    if ((await target.and(window.locator(':focus')).count()) > 0) return window.keyboard.press('Enter')
    await window.keyboard.press('ArrowDown')
  }
  throw new Error(`O menu “${menu}” não tem “${action}”`)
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

/** Fotos nos dois temas e nas três larguras, só quando `MAIRU_SCREENSHOTS` aponta uma pasta. */
export async function takePhotos(app: ElectronApplication, window: Page, name: string): Promise<void> {
  if (!process.env['MAIRU_SCREENSHOTS']) return
  for (const theme of ['light', 'dark'] as const)
    for (const width of [1360, 900, 480]) {
      await app.evaluate(
        ({ BrowserWindow, nativeTheme }, { theme, width }) => {
          nativeTheme.themeSource = theme
          BrowserWindow.getAllWindows()[0]?.setContentSize(width, 900)
        },
        { theme, width },
      )
      await window.waitForTimeout(500)
      await screenshot(window, `${name}-${theme}-${width}`, true)
    }
}
