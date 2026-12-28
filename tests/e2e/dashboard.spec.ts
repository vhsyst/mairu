import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'

const CARDS = join('decks', 'verbs-dddddddddddd', 'cards')
const CREATED = 'created: 2020-01-01T10:00:00-03:00'

function createVault(root: string): void {
  mkdirSync(root)
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
}

function addCards(root: string): void {
  mkdirSync(join(root, CARDS), { recursive: true })
  writeFileSync(join(root, CARDS, '..', 'deck.md'), `---\nid: dddddddddddd\nname: Verbs\nstories: []\n${CREATED}\n---\n`)
  for (const id of ['caaaaaaaaaaa', 'cbbbbbbbbbbb'])
    writeFileSync(join(root, CARDS, `${id}.md`), `---\nid: ${id}\n${CREATED}\n---\n\n${id}\n\n<!-- back -->\n\nverso\n`)
}

/** Só com Tab e Enter, como quem não usa o mouse (RNF-08). */
async function press(window: Page, name: string): Promise<void> {
  const target = window.getByRole('button', { name, exact: true })
  await expect(target).toBeEnabled()
  for (let step = 0; step < 40; step++) {
    if ((await target.and(window.locator(':focus')).count()) > 0) return window.keyboard.press('Enter')
    await window.keyboard.press('Tab')
  }
  throw new Error(`O Tab não chega a “${name}”`)
}

async function screenshot(window: Page, name: string): Promise<void> {
  const folder = process.env['MAIRU_SCREENSHOTS']
  if (folder) await window.screenshot({ path: join(folder, `${name}.png`), fullPage: true })
}

test('RF-01, RF-02, RNF-06, RNF-07: shows what to study today and starts it in one step', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-dashboard-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault)
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))

  let { app, close } = await launchApp(packaged, data)
  try {
    let window = await app.firstWindow()
    const titles = () => window.getByRole('heading', { level: 2 })
    const review = () => window.getByRole('region', { name: 'Revisão' })

    // Um vault vazio: nada a revisar, e os decks a um passo.
    await expect(titles()).toHaveText(['Deck do dia', 'História atual', 'MAR', 'Decks'])
    await expect(review()).toContainText('Nada para revisar agora.')
    await expect(review().getByRole('button')).toHaveCount(0)
    await screenshot(window, 'dashboard-empty')
    await press(window, 'Ver decks')
    await expect(window.getByText('Nenhum deck ainda')).toBeVisible()
    await press(window, '← Painel')
    await expect(review()).toBeVisible()
    await close()

    addCards(vault)
    ;({ app, close } = await launchApp(packaged, data))
    window = await app.firstWindow()
    await expect(review()).toContainText('2 cards')
    await screenshot(window, 'dashboard-wide')

    // RNF-07: um clique depois de abrir o app.
    await window.getByRole('button', { name: 'Revisar', exact: true }).click()
    await expect(window.getByRole('group', { name: 'Frente' })).toBeFocused()
    await window.keyboard.press('1')
    await expect(window.getByText('1 de 2')).toBeVisible()
    await press(window, '← Painel')

    await expect(titles()).toHaveText(['Rever hoje', 'Deck do dia', 'História atual', 'MAR', 'Decks'])
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(480, 700))
    await expect.poll(() => window.evaluate('window.innerWidth')).toBeLessThanOrEqual(480)
    await expect
      .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
      .toBe(0)
    await screenshot(window, 'dashboard-narrow')
    await press(window, 'Rever')
    await expect(window.getByRole('heading', { name: 'Rever hoje', exact: true })).toBeVisible()
    await expect(window.getByRole('group', { name: 'Frente' })).toBeFocused()
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
