import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, screenshot } from './window-actions.ts'

const PARTS = 5
const TEXT = 'Every evening, Nora climbed the narrow stairs and lit the lamp before the first boats came home. '

/** Uma história com áudio geral e na segunda e terceira partes. */
function createVault(root: string): void {
  const story = join(root, 'stories', 'the-lighthouse-keeper-ssssssssssss')
  mkdirSync(story, { recursive: true })
  mkdirSync(join(root, 'audio'))
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
  const audio = 'audio/all-aaaaaaaa.mp3'
  writeFileSync(join(root, audio), 'sound')
  const parts = Array.from({ length: PARTS }, (_, index) => {
    const partAudio = index === 1 || index === 2 ? ` audio="${audio}"` : ''
    return `<!-- part: paaaaaaaaaa${index}${partAudio} -->\n\n${TEXT.repeat(5)}\n`
  })
  const fields = `id: ssssssssssss\ntitle: The Lighthouse Keeper\naudio: ${audio}\ncreated: 2026-12-01T10:00:00-03:00`
  writeFileSync(join(story, 'story.md'), `---\n${fields}\n---\n\n${parts.join('\n')}`)
}

const parts = (window: Page) => window.getByRole('list', { name: 'Partes' }).getByRole('listitem')
const progress = (window: Page) => window.getByRole('region', { name: 'Progresso' })
const expectFontSize = (window: Page, size: string) =>
  expect(parts(window).first().getByText('Every evening')).toHaveCSS('font-size', size)

/** Pelo teclado, como `press`. */
async function toggle(window: Page, name: string): Promise<void> {
  const checkbox = window.getByRole('checkbox', { name, exact: true })
  for (let step = 0; step < 40; step++) {
    if ((await checkbox.and(window.locator(':focus')).count()) > 0) return window.keyboard.press('Space')
    await window.keyboard.press('Tab')
  }
  throw new Error(`O Tab não chega a “${name}”`)
}

async function openStory(window: Page): Promise<void> {
  await press(window, 'Histórias')
  await window.getByRole('button', { name: /The Lighthouse Keeper/ }).press('Enter')
  await expect(parts(window)).toHaveCount(PARTS)
}

test('RF-11 to RF-15, RN-02 to RN-05: studies a whole story and continues after a restart', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-reading-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const events = () => {
    const month = join(vault, 'history', readdirSync(join(vault, 'history'))[0]!)
    const lines = readFileSync(join(month, readdirSync(month)[0]!), 'utf8').trim().split('\n')
    return lines.map((line) => (JSON.parse(line) as { type: string }).type)
  }

  let { app, close } = await launchApp(packaged, data)
  const resize = async (width: number, height: number) => {
    await app.evaluate(({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0]?.setSize(w!, h!), [width, height])
  }
  try {
    let window = await app.firstWindow()
    await resize(1360, 900)
    await openStory(window)
    await expect(progress(window)).toContainText('Não iniciada')
    await expect(window.getByText('Você está aqui')).toHaveCount(0)
    expect(await window.evaluate('scrollY')).toBe(0)

    await press(window, 'Começar')
    await expect(progress(window)).toContainText('Em andamento')
    await expect(parts(window).first()).toContainText('Você está aqui')

    // Marcar uma parte não move a página nem tira o foco dela.
    await toggle(window, 'Parte 1: Marcar como lida')
    await expect(parts(window).nth(1)).toContainText('Você está aqui')
    await expect(window.getByRole('checkbox', { name: 'Parte 1: Lida' })).toBeFocused()
    await toggle(window, 'Parte 2: Marcar como lida')
    await expect(parts(window).nth(2)).toContainText('Você está aqui')
    await expect(progress(window)).toContainText('2 de 5 partes lidas')
    await screenshot(window, 'reading-1360', true)

    // RF-14: pelos atalhos e pelos botões.
    await expectFontSize(window, '20px')
    await window.keyboard.press('Control+Equal')
    await expectFontSize(window, '22px')
    await press(window, 'Aumentar a fonte')
    await expectFontSize(window, '24px')
    await window.keyboard.press('Control+0')
    await expectFontSize(window, '20px')
    await window.keyboard.press('Control+Minus')
    await expectFontSize(window, '18px')

    // O menu do Electron não pode dar zoom na janela com as mesmas teclas.
    const pressNatively = () =>
      app.evaluate(({ BrowserWindow }) => {
        const { webContents } = BrowserWindow.getAllWindows()[0]!
        for (const type of ['keyDown', 'keyUp'] as const)
          webContents.sendInputEvent({ type, keyCode: '-', modifiers: ['control'] })
      })
    const zoom = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.webContents.getZoomLevel())
    await pressNatively()
    await expectFontSize(window, '16px')
    expect(await zoom()).toBe(0)
    await expect(window.getByRole('button', { name: 'Diminuir a fonte' })).toBeDisabled()
    await close()

    // RF-13: volta para a mesma parte, com a mesma fonte.
    ;({ app, close } = await launchApp(packaged, data))
    window = await app.firstWindow()
    await resize(900, 760)
    await openStory(window)
    await expect(parts(window).nth(2).getByRole('region')).toBeFocused()
    await expect(parts(window).nth(2).getByText('Você está aqui')).toBeInViewport()
    expect(await window.evaluate('scrollY')).toBeGreaterThan(100)
    await expectFontSize(window, '16px')
    await screenshot(window, 'reading-900')

    // RN-04: faltando partes, concluir pede confirmação.
    await press(window, 'Concluir')
    await expect(window.getByRole('dialog')).toContainText('Faltam 3 partes para ler.')
    await screenshot(window, 'reading-finish')
    await window.keyboard.press('Enter')
    await expect(window.getByRole('dialog')).toHaveCount(0)
    // Cliques no mesmo instante, antes de a tela receber cada resultado: nenhum se perde nem conta duas vezes.
    await window.evaluate(`{
      const boxes = [...document.querySelectorAll('ol input[type=checkbox]:not(:checked)')]
      for (const box of [...boxes, boxes[0]]) box.click()
    }`)
    await expect(window.getByText('Você leu todas as partes.')).toBeVisible()
    await press(window, 'Concluir')
    await expect(window.getByText('História concluída!')).toBeVisible()
    await expect(progress(window)).toContainText('Concluída')
    await screenshot(window, 'reading-finished', true)

    // RN-05: reabrir mantém as partes lidas, e reler as zera.
    await press(window, 'Reabrir')
    await expect(progress(window)).toContainText('Em andamento')
    await expect(progress(window)).toContainText('5 de 5 partes lidas')
    await press(window, 'Concluir')
    await press(window, 'Reler')
    await expect(progress(window)).toContainText('0 de 5 partes lidas')
    await expect(parts(window).first().getByRole('region')).toBeFocused()

    await toggle(window, 'Parte 1: Marcar como lida')
    await expect(parts(window).nth(1)).toContainText('Você está aqui')
    await resize(480, 800)
    await expect
      .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
      .toBe(0)
    await screenshot(window, 'reading-480', true)

    expect(events()).toEqual([
      'story_started',
      ...Array.from({ length: PARTS }, () => 'part_read'),
      'story_finished',
      'story_reopened',
      'story_finished',
      'story_reread',
      'part_read',
    ])
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
