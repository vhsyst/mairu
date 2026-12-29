import { expect, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'

test('opens the window on the home screen', async ({}, testInfo) => {
  const packaged = testInfo.project.name === 'packaged'
  const { app, close } = await launchApp(packaged)
  try {
    const window = await app.firstWindow()
    await expect(window.getByRole('img', { name: 'Mairú' })).toBeVisible()
    await expect(window.getByRole('heading', { name: 'Vamos começar?' })).toBeVisible()
    await expect(window.getByRole('button', { name: 'Criar vault' })).toBeVisible()
    // Garante que o teste abriu mesmo a versão empacotada, e não a de desenvolvimento.
    expect(await app.evaluate(({ app }) => app.isPackaged)).toBe(packaged)
  } finally {
    await close()
  }
})
