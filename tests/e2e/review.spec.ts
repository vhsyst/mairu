import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'

const DECK = join('decks', 'verbs-dddddddddddd')

/** Um vault com um deck e um card novo para cada frente, na ordem. */
function createVault(root: string, fronts: string[]): void {
  const cards = join(root, DECK, 'cards')
  mkdirSync(cards, { recursive: true })
  const review = { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null }
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ format: 1, id: 'vvvvvvvvvvvv', name: 'Inglês', review }))
  writeFileSync(
    join(root, DECK, 'deck.md'),
    '---\nid: dddddddddddd\nname: Verbs\nstories: []\ncreated: 2020-01-01T10:00:00-03:00\n---\n',
  )
  fronts.forEach((front, index) => {
    const id = `c${String(index).padStart(11, '0')}`
    // O primeiro tem um áudio que não existe: o player aparece do mesmo jeito.
    const audio = index === 0 ? 'audio: audio/missing.wav\n' : ''
    writeFileSync(
      join(cards, `${id}.md`),
      `---\nid: ${id}\n${audio}created: 2020-01-01T10:0${index}:00-03:00\n---\n\n${front}\n\n<!-- back -->\n\nverso de ${front}\n`,
    )
  })
}

/** As respostas gravadas, sem os ids. */
function history(root: string): (number | 'undo')[] {
  const files = readdirSync(join(root, 'history'), { recursive: true, encoding: 'utf8' })
  return files
    .filter((path) => path.endsWith('.jsonl'))
    .flatMap((path) => readFileSync(join(root, 'history', path), 'utf8').trimEnd().split('\n'))
    .map((line) => JSON.parse(line) as { type: string; rating: number })
    .map(({ type, rating }) => (type === 'undo' ? 'undo' : rating))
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
  if (folder) await window.screenshot({ path: join(folder, `${name}.png`) })
}

test('RF-27, RF-29, RF-30, RF-31: reviews with the keyboard and resumes "Rever hoje"', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-review-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  mkdirSync(data)
  createVault(vault, ['climb', 'fall', 'run'])
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))

  let { app, close } = await launchApp(packaged, data)
  try {
    let window = await app.firstWindow()
    const front = () => window.getByRole('group', { name: 'Frente' })
    const back = () => window.getByRole('group', { name: 'Verso' })
    const ratings = () => window.getByRole('group', { name: 'Respostas' }).getByRole('button')
    const heading = (name: string) => window.getByRole('heading', { name, exact: true })

    await expect(window.getByRole('region', { name: 'Revisão' })).toContainText('3 cards')
    // RN-28: sem cards pulados, "Rever hoje" não existe.
    await expect(heading('Rever hoje')).toHaveCount(0)
    await screenshot(window, 'review-entry')
    await press(window, 'Revisar')
    await expect(front()).toHaveText('climb')
    await expect(front()).toBeFocused()
    await expect(window.getByText('0 de 3')).toBeVisible()
    await expect(window.getByRole('button', { name: 'Tocar áudio do card' })).toBeVisible()

    // RN-18: antes de virar, só "Pular", e as outras teclas não respondem.
    await expect(ratings()).toHaveCount(1)
    await expect(ratings()).toContainText('Não lembrei')
    await window.keyboard.press('3')
    await expect(back()).toHaveCount(0)
    await window.keyboard.press('Space')
    await expect(back()).toHaveText('verso de climb')
    await expect(back()).toBeFocused()
    await expect(ratings()).toHaveCount(4)
    // RN-17
    await expect(ratings().nth(1)).toContainText('Lembrei com muito esforço')
    await expect(window.getByText('Se você esqueceu, use Pular.')).toBeVisible()
    await screenshot(window, 'review')

    await window.keyboard.press('3')
    await expect(front()).toHaveText('fall')
    await expect(back()).toHaveCount(0)
    await expect(window.getByText('1 de 3')).toBeVisible()

    // Desfazer traz o card de volta pela frente.
    await window.keyboard.press('Control+z')
    await expect(front()).toHaveText('climb')
    await expect(back()).toHaveCount(0)
    await expect(window.getByText('0 de 3')).toBeVisible()
    await expect(window.getByRole('button', { name: 'Desfazer última resposta' })).toBeDisabled()

    // RNF-06, e uma sessão até o fim com um Pular sem virar o card.
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(480, 700))
    await window.keyboard.press('Space')
    await expect(ratings()).toHaveCount(4)
    await expect
      .poll(() => window.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'))
      .toBe(0)
    await screenshot(window, 'review-narrow')
    await window.keyboard.press('4')
    await expect(front()).toHaveText('fall')
    await window.keyboard.press('1')
    await expect(front()).toHaveText('run')
    await window.keyboard.press('1')
    await expect(window.getByText('3 de 3')).toBeVisible()
    await expect(heading('Nenhum card falta neste deck')).toBeFocused()
    await screenshot(window, 'review-end')

    // Também na tela final.
    await press(window, 'Desfazer última resposta')
    await expect(front()).toHaveText('run')
    await window.keyboard.press('1')
    await expect(window.getByText('Rever hoje: 2 cards')).toBeVisible()
    expect(history(vault)).toEqual([3, 'undo', 4, 1, 1, 'undo', 1])

    // RN-29: continua pendente ao reabrir, e aparece primeiro.
    await close()
    ;({ app, close } = await launchApp(packaged, data))
    window = await app.firstWindow()
    await expect(window.getByRole('heading', { level: 2 })).toHaveText(['Rever hoje', 'Deck do dia', 'MAR', 'Decks'])
    await press(window, 'Rever')
    await expect(front()).toHaveText('fall')
    // RN-25: pular de novo põe o card no fim, sem avançar.
    await window.keyboard.press('1')
    await expect(front()).toHaveText('run')
    await expect(window.getByText('0 de 2')).toBeVisible()
    await window.keyboard.press('Space')
    await window.keyboard.press('2')
    await expect(front()).toHaveText('fall')
    await expect(window.getByText('1 de 2')).toBeVisible()
    // O único card que resta volta logo em seguida, pela frente.
    await window.keyboard.press('Space')
    await window.keyboard.press('1')
    await expect(back()).toHaveCount(0)
    await expect(front()).toHaveText('fall')
    await window.keyboard.press('Space')
    await window.keyboard.press('3')
    await expect(window.getByText('Você terminou a revisão de hoje.')).toBeVisible()
    await press(window, '← Decks')
    await expect(heading('Rever hoje')).toHaveCount(0)
    await expect(window.getByText('Nada para revisar agora.')).toBeVisible()
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
