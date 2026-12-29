import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, screenshot } from './window-actions.ts'

const FRONTS = ['climb', 'fall', 'run']

/** A janela de arquivos é do sistema, e o Playwright não a controla. */
async function answerFileDialog(app: ElectronApplication, chosen: string): Promise<void> {
  await app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [chosen] })
  }, chosen)
}

/** Os arquivos de uma pasta do vault, inclusive das pastas dentro dela, em ordem. */
function filesIn(vault: string, folder: string, extension: string): string[] {
  return readdirSync(join(vault, folder), { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith(extension))
    .sort()
    .map((path) => join(vault, folder, path))
}

function readReviews(vault: string): { type: string; card: string; rating: number }[] {
  return filesIn(vault, 'history', '.jsonl')
    .flatMap((path) => readFileSync(path, 'utf8').trimEnd().split('\n'))
    .map((line) => JSON.parse(line) as { type: string; card: string; rating: number })
}

/** Vira o card, se pedido, responde e devolve a frente que estava na tela. */
async function answer(window: Page, position: string, key: string, reveal: boolean): Promise<string> {
  await expect(window.getByText(position, { exact: true })).toBeVisible()
  const front = await window.getByRole('group', { name: 'Frente' }).innerText()
  if (reveal) {
    await window.keyboard.press('Space')
    await expect(window.getByRole('group', { name: 'Verso' })).toHaveText(`verso de ${front}`)
  }
  await window.keyboard.press(key)
  return front
}

test('RN-16, RN-24, RN-28, RN-29, RN-35, RN-42: studies from an empty folder and resumes', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-main-'))
  const [data, vault, audio] = [join(folder, 'data'), join(folder, 'vault'), join(folder, 'climb.mp3')]
  mkdirSync(data)
  mkdirSync(vault)
  writeFileSync(audio, 'sound')

  let { app, close } = await launchApp(packaged, data)
  try {
    let window = await app.firstWindow()
    const titles = () => window.getByRole('heading', { level: 2 })
    const review = () => window.getByRole('region', { name: 'Revisão' })
    const listening = () => window.getByRole('region', { name: 'MAR' })
    const reopen = async () => {
      ;({ app, close } = await launchApp(packaged, data))
      window = await app.firstWindow()
      await expect(window.getByRole('button', { name: 'Vault: Inglês', exact: true })).toBeVisible()
    }

    await answerFileDialog(app, vault)
    await press(window, 'Criar vault')
    await window.getByLabel('Nome').fill('Inglês')
    await press(window, 'Escolher pasta')
    await expect(window.getByText(vault)).toBeVisible()
    await press(window, 'Criar')
    await expect(window.getByRole('button', { name: 'Vault: Inglês', exact: true })).toBeVisible()

    await answerFileDialog(app, audio)
    await press(window, 'Ver decks')
    await press(window, 'Novo deck')
    await window.getByLabel('Nome').fill('Verbs')
    await window.keyboard.press('Enter')
    await expect(window.getByRole('heading', { name: 'Verbs', exact: true })).toBeVisible()
    await press(window, 'Novo card')
    for (const [index, front] of FRONTS.entries()) {
      await window.getByRole('textbox', { name: 'Frente' }).fill(front)
      await window.getByRole('textbox', { name: 'Verso' }).fill(`verso de ${front}`)
      if (index === 0) {
        await press(window, 'Escolher áudio')
        await expect(window.getByText('Áudio: climb.mp3')).toBeVisible()
      }
      await window.keyboard.press('Control+Enter')
      await expect(window.getByText(index === 0 ? '1 card criado' : `${index + 1} cards criados`)).toBeVisible()
    }
    await window.keyboard.press('Escape')
    await expect(window.getByRole('list', { name: 'Cards' }).getByRole('listitem')).toHaveCount(3)
    await press(window, 'Voltar para os decks')
    await press(window, 'Início')

    // Os cards podem ter sido criados no mesmo segundo: a ordem deles não importa aqui.
    await expect(review()).toContainText('3 cards')
    await press(window, 'Revisar agora')
    const first = await answer(window, '0 de 3', '3', true)
    const skipped = await answer(window, '1 de 3', '1', false)
    const last = await answer(window, '2 de 3', '4', true)
    expect([first, skipped, last].sort()).toEqual(FRONTS)
    await expect(window.getByRole('button', { name: 'Rever o pulado' })).toBeVisible()
    await press(window, 'Início')

    await press(window, 'Registrar sessão de MAR')
    await window.getByLabel('Título').fill('Podcast sobre faróis')
    await window.getByLabel('Duração (minutos)').fill('30')
    await window.getByRole('radio', { name: '3' }).check()
    await window.keyboard.press('Enter')
    await expect(window.getByRole('dialog')).toHaveCount(0)

    const expectDashboard = async () => {
      await expect(titles()).toHaveText(['Rever hoje', 'Deck do dia', 'Histórias', 'MAR', 'Decks'])
      await expect(review()).toContainText('1 card')
      await expect(review()).toContainText('Nada para revisar agora.')
      await expect(listening()).toContainText(/Esta semana.*30 min de MAR\s*3 cards revisados/)
    }
    await expectDashboard()
    await screenshot(window, 'main-flow', true)

    // O que ficou no disco.
    expect(JSON.parse(readFileSync(join(vault, 'mairu.json'), 'utf8'))).toMatchObject({ format: 1, name: 'Inglês' })
    expect(filesIn(vault, 'decks', 'deck.md')).toHaveLength(1)
    const cards = filesIn(vault, 'decks', '.md').filter((path) => basename(path) !== 'deck.md')
    expect(cards).toHaveLength(3)
    const [copied, ...otherAudios] = filesIn(vault, 'audio', '.mp3')
    expect(otherAudios).toEqual([])
    expect(basename(copied ?? '')).toMatch(/^climb-[0-9a-f]{8}\.mp3$/)
    expect(existsSync(audio)).toBe(true)
    const sessions = filesIn(vault, 'listening', '.md')
    expect(sessions).toHaveLength(1)
    expect(readFileSync(sessions[0] ?? '', 'utf8')).toContain('minutes: 30')
    const idOf = (front: string) => {
      const text = cards.map((path) => readFileSync(path, 'utf8')).find((text) => text.includes(`verso de ${front}`))
      return /^id: (.+)$/m.exec(text ?? '')?.[1]
    }
    const reviews = readReviews(vault)
    expect(reviews.map(({ type, card, rating }) => [type, card, rating])).toEqual([
      ['review', idOf(first), 3],
      ['review', idOf(skipped), 1],
      ['review', idOf(last), 4],
    ])

    await close()
    await reopen()
    await expectDashboard()

    // O índice é refeito a partir dos arquivos do vault.
    await close()
    expect(existsSync(join(data, 'indexes'))).toBe(true)
    rmSync(join(data, 'indexes'), { recursive: true, maxRetries: 5, retryDelay: 200 })
    await reopen()
    await expectDashboard()

    await press(window, 'Rever')
    expect(await answer(window, '0 de 1', '3', true)).toBe(skipped)
    await expect(window.getByText('Você terminou a revisão de hoje.')).toBeVisible()
    await press(window, 'Início')
    await expect(titles()).toHaveText(['Deck do dia', 'Histórias', 'MAR', 'Decks'])
    expect(readReviews(vault)).toHaveLength(4)
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
