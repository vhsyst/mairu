import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'

/** A janela de pastas é do sistema, e o Playwright não a controla. */
async function answerFolderDialog(app: ElectronApplication, folder: string): Promise<void> {
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [folder] })
  }, folder)
}

async function createVault(app: ElectronApplication, window: Page, folder: string, name: string): Promise<void> {
  await answerFolderDialog(app, folder)
  await window.getByLabel('Nome').fill(name)
  await window.getByRole('button', { name: 'Escolher pasta' }).click()
  await expect(window.getByText(folder)).toBeVisible()
  await window.getByRole('button', { name: 'Criar', exact: true }).click()
  await expect(window.getByRole('button', { name: `Vault: ${name}`, exact: true })).toBeVisible()
}

test('RF-48, RF-49, RF-50, RN-46, RN-47, RN-53: creates, switches, reopens and removes vaults', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-vaults-'))
  const [data, english, french, copy] = ['data', 'english', 'french', 'copy'].map((name) => join(folder, name)) as [
    string,
    string,
    string,
    string,
  ]
  for (const path of [data, english, french]) mkdirSync(path)

  let launched = await launchApp(packaged, data)
  try {
    let window = await launched.app.firstWindow()
    await window.getByRole('button', { name: 'Criar vault' }).click()
    await createVault(launched.app, window, english, 'Inglês')

    await window.getByRole('button', { name: 'Vault: Inglês' }).click()
    await window.getByRole('button', { name: 'Criar vault' }).click()
    await createVault(launched.app, window, french, 'Francês')

    await window.getByRole('button', { name: 'Vault: Francês' }).click()
    await window.getByRole('button', { name: english }).click()
    await expect(window.getByRole('button', { name: 'Vault: Inglês', exact: true })).toBeVisible()

    await launched.close()
    launched = await launchApp(packaged, data)
    window = await launched.app.firstWindow()
    await expect(window.getByRole('button', { name: 'Vault: Inglês', exact: true })).toBeVisible()

    // Uma mudança feita por fora aparece ao voltar para a janela.
    const settings = join(english, 'mairu.json')
    writeFileSync(settings, readFileSync(settings, 'utf8').replace('Inglês', 'English'))
    await launched.app.evaluate(({ app, BrowserWindow }) => {
      app.emit('browser-window-focus', {}, BrowserWindow.getAllWindows()[0])
    })
    await expect(window.getByRole('button', { name: 'Vault: English', exact: true })).toBeVisible()

    cpSync(english, copy, { recursive: true })
    await answerFolderDialog(launched.app, copy)
    await window.getByRole('button', { name: 'Vault: English' }).click()
    await window.getByRole('button', { name: 'Abrir pasta' }).click()
    await expect(window.getByRole('button', { name: 'Vault: English' })).toHaveAttribute('title', copy)

    await window.getByRole('button', { name: 'Vault: English' }).click()
    await window.getByRole('button', { name: 'Remover Francês da lista' }).click()
    await expect(window.getByText(french)).toHaveCount(0)
    expect(existsSync(join(french, 'mairu.json'))).toBe(true)
    if (process.env['MAIRU_SCREENSHOTS'])
      await window.screenshot({ path: join(process.env['MAIRU_SCREENSHOTS'], 'menu.png') })

    // Sem a pasta do último usado, o app volta ao Início e a mantém na lista.
    await launched.close()
    rmSync(copy, { recursive: true })
    launched = await launchApp(packaged, data)
    window = await launched.app.firstWindow()
    await expect(window.getByRole('alert')).toContainText('A pasta não foi encontrada')
    await expect(window.getByRole('button', { name: 'Remover English da lista' })).toHaveCount(2)
    if (process.env['MAIRU_SCREENSHOTS']) {
      await window.screenshot({ path: join(process.env['MAIRU_SCREENSHOTS'], 'problem.png') })
      await window.getByRole('button', { name: 'Criar vault' }).click()
      await window.screenshot({ path: join(process.env['MAIRU_SCREENSHOTS'], 'create.png') })
    }
  } finally {
    await launched.close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})

test('opens only one window for the same data', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const data = mkdtempSync(join(tmpdir(), 'mairu-e2e-lock-'))
  const first = await launchApp(packaged, data)
  try {
    const window = await first.app.firstWindow()
    await expect(window.getByRole('button', { name: 'Criar vault' })).toBeVisible()
    // A segunda execução fecha sozinha; o Playwright pode ver isso como falha ao abrir.
    const second = await launchApp(packaged, data).catch(() => null)
    if (second) await expect.poll(() => second.app.process().exitCode).not.toBeNull()
    expect(first.app.windows()).toHaveLength(1)
  } finally {
    await first.close()
    rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
