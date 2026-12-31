import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { select } from './select-text.ts'
import { choose, press, screenshot } from './window-actions.ts'

test('RF-06 to RF-19, RN-32, RN-48: creates, reads, annotates, edits and finishes a story, and resumes', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-story-flow-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  for (const path of [data, vault]) mkdirSync(path)

  let { app, close } = await launchApp(packaged, data)
  const resize = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1360, 900))
  try {
    let window = await app.firstWindow()
    await resize()
    const progress = () => window.getByRole('region', { name: 'Progresso' })
    const bar = () => window.getByRole('group', { name: 'Texto selecionado' })
    const highlights = () => window.getByRole('list', { name: 'Grifos' }).getByRole('listitem')
    const stickies = () => window.getByRole('list', { name: 'Post-its' }).getByRole('listitem')
    const painted = () => window.evaluate("[...(CSS.highlights.get('note') ?? [])].map(String).join('|')")
    const reopen = async () => {
      ;({ app, close } = await launchApp(packaged, data))
      window = await app.firstWindow()
      await resize()
      await press(window, 'Histórias')
      await window.getByRole('button', { name: /The Lighthouse/ }).press('Enter')
    }

    // A janela de arquivos é do sistema, e o Playwright não a controla.
    await app.evaluate(({ dialog }, chosen) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [chosen] })
    }, vault)
    await press(window, 'Criar vault')
    await window.getByLabel('Nome').fill('Inglês')
    await press(window, 'Escolher pasta')
    await expect(window.getByText(vault)).toBeVisible()
    await press(window, 'Criar')

    // Criar.
    await press(window, 'Histórias')
    await press(window, 'Nova história')
    await window.getByLabel('Título').fill('The Lighthouse')
    await press(window, 'Dividir um texto')
    await window.getByLabel('Texto inteiro').fill('Nora climbed the narrow stairs.\n\nThe wind was loud that night.')
    await press(window, 'Adicionar ao fim')
    await press(window, 'Criar história')
    await expect(progress()).toContainText('Não iniciada')

    // Ler, grifar e anotar.
    await press(window, 'Começar')
    // Começar leva o foco até a parte: uma tecla antes disso se perderia.
    await expect(window.getByText('Você está aqui')).toBeVisible()
    await window.getByRole('checkbox', { name: 'Parte 1: Marcar como lida' }).press('Space')
    await expect(progress()).toContainText('1 de 2 partes lida')
    await select(window, 'narrow stairs')
    await bar().getByRole('button', { name: 'Grifar', exact: true }).click()
    await expect(highlights()).toHaveCount(1)
    await select(window, 'was loud')
    await bar().getByRole('button', { name: 'Grifar e anotar' }).click()
    await window.keyboard.type('Barulhento.')
    await window.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click()
    await expect(highlights()).toHaveCount(2)

    // Editar: um trecho continua, e o outro some.
    await choose(window, 'Mais ações da história', 'Editar história')
    await window.getByRole('textbox', { name: 'Texto da parte 1' }).fill('That night, Nora climbed the narrow stairs.')
    await window.getByRole('textbox', { name: 'Texto da parte 2' }).fill('Everything was quiet.')
    await press(window, 'Salvar')

    // Concluir.
    await window.getByRole('checkbox', { name: 'Parte 2: Marcar como lida' }).press('Space')
    await expect(progress()).toContainText('2 de 2 partes lidas')
    await press(window, 'Concluir')

    const expectStory = async () => {
      await expect(progress()).toContainText('Concluída')
      await expect(progress()).toContainText('2 de 2 partes lidas')
      await expect(highlights()).toHaveCount(1)
      await expect.poll(painted).toBe('narrow stairs')
      await expect(stickies()).toHaveCount(1)
      await expect(stickies().locator('blockquote')).toHaveText('was loud')
      await expect(stickies()).toContainText('Barulhento.')
    }
    await expectStory()
    await screenshot(window, 'story-flow', true)
    await close()

    await reopen()
    await expectStory()
    await close()

    // O índice é refeito a partir dos arquivos do vault.
    expect(existsSync(join(data, 'indexes'))).toBe(true)
    rmSync(join(data, 'indexes'), { recursive: true, maxRetries: 5, retryDelay: 200 })
    await reopen()
    await expectStory()

    const [story] = readdirSync(join(vault, 'stories'))
    const notes = join(vault, 'stories', story!, 'notes')
    expect(readdirSync(notes)).toHaveLength(2)
    const history = readdirSync(join(vault, 'history'), { recursive: true, encoding: 'utf8' })
      .filter((path) => path.endsWith('.jsonl'))
      .flatMap((path) => readFileSync(join(vault, 'history', path), 'utf8').trim().split('\n'))
    expect(history.map((line) => (JSON.parse(line) as { type: string }).type)).toEqual([
      'story_started',
      'part_read',
      'part_read',
      'story_finished',
    ])
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
