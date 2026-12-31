import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ElectronApplication, expect, type Page, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'
import { press, screenshot } from './window-actions.ts'

const SAMPLE = join(import.meta.dirname, '..', 'vaults', '0.1.0', 'vault')

/** Guarda as pastas pedidas, em vez de abrir o gerenciador de arquivos. */
async function catchOpenedFolders(app: ElectronApplication): Promise<() => Promise<string[]>> {
  await app.evaluate(({ shell }) => {
    const opened: string[] = []
    Object.assign(globalThis, { opened })
    shell.openPath = async (path) => {
      opened.push(path)
      return ''
    }
  })
  return () => app.evaluate(() => (globalThis as unknown as { opened: string[] }).opened)
}

async function takePhotos(app: ElectronApplication, window: Page, name: string): Promise<void> {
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

test('RF-40, RN-87: copies the vault, shows the last copy and opens its folder', async ({}, testInfo) => {
  // A cópia só fica completa cerca de 40 s depois de o vault abrir.
  test.setTimeout(150_000)
  const packaged = testInfo.project.name === 'packaged'
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-backups-'))
  const [data, vault] = [join(folder, 'data'), join(folder, 'vault')]
  const backups = join(data, 'backups')
  mkdirSync(data)
  cpSync(SAMPLE, vault, { recursive: true })
  writeFileSync(join(data, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Inglês' }]))
  const copies = () => {
    const [name] = readdirSync(backups)
    return readdirSync(join(backups, name!)).map((copy) => join(backups, name!, copy))
  }

  let { app, close } = await launchApp(packaged, data)
  try {
    let window = await app.firstWindow()
    let opened = await catchOpenedFolders(app)
    await press(window, 'Ajustes')
    await expect(window.getByRole('heading', { name: 'Cópias de segurança' })).toBeVisible()
    await expect(window.getByText('Fazendo a primeira…')).toBeVisible()
    await expect(window.getByText(new RegExp(`de ${new Date().getFullYear()} às`))).toBeVisible({ timeout: 70_000 })
    expect(copies()).toHaveLength(1)
    expect(existsSync(join(copies()[0]!, 'mairu.json'))).toBe(true)

    await press(window, 'Abrir pasta das cópias')
    await expect.poll(opened).toEqual([join(backups, readdirSync(backups)[0]!)])
    await takePhotos(app, window, 'backups')

    // Uma cópia aberta onde está seria alterada.
    await app.evaluate(({ dialog }, path) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] })
    }, copies()[0]!)
    await window.evaluate('window.mairu.vaults.openFolder()')
    await expect(window.getByText('Esta pasta é uma cópia de segurança', { exact: false })).toBeVisible()
    await close()

    // Sem o vault, o aviso ainda leva às cópias.
    renameSync(vault, `${vault}-away`)
    ;({ app, close } = await launchApp(packaged, data))
    window = await app.firstWindow()
    opened = await catchOpenedFolders(app)
    await press(window, 'Abrir pasta das cópias')
    await expect.poll(opened).toEqual([backups])
    await takePhotos(app, window, 'backups-problem')
    renameSync(`${vault}-away`, vault)
    await close()

    // Uma falha avisa, e o vault abre assim mesmo.
    rmSync(backups, { recursive: true })
    writeFileSync(backups, 'não é uma pasta')
    ;({ app, close } = await launchApp(packaged, data))
    window = await app.firstWindow()
    await expect(window.getByRole('heading', { name: 'Bom estudo!' })).toBeVisible()
    await expect(window.getByText('A cópia de segurança não foi feita.', { exact: false })).toBeVisible()
    await takePhotos(app, window, 'backups-failure')
  } finally {
    await close().catch(() => undefined)
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
