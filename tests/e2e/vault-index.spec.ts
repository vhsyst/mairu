import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { generateVault } from '../../scripts/perf/generate-vault.ts'
import { launchApp } from './launch-app.ts'

const SIZE = { stories: 2, cards: 20, reviews: 100, notesPerStory: 1, listeningSessions: 2 }

// O worker e o módulo nativo dentro dele só podem ser conferidos no app de verdade, sobretudo empacotado.
test('RN-48: builds the index of a vault in a worker', async ({}, testInfo) => {
  const folder = mkdtempSync(join(tmpdir(), 'mairu-e2e-index-'))
  const root = join(folder, 'vault')
  generateVault(root, SIZE)
  const { app, close } = await launchApp(testInfo.project.name === 'packaged')
  try {
    await app.firstWindow()
    const result = await app.evaluate(
      async ({ app }, { folder, root }) => {
        const { createRequire } = process.getBuiltinModule('node:module')
        const load = createRequire(`${app.getAppPath()}/package.json`)
        const { createVaultIndex } = load('./out/main/vault-index.js') as typeof import('../../src/main/vault-index')
        const index = createVaultIndex(folder, root)
        const first = await index.sync()
        const second = await index.sync()
        const seen = { first, second, cards: index.cards().length, problems: index.problems() }
        await index.close()
        return seen
      },
      { folder, root },
    )
    expect(result.first).toMatchObject({ status: 'ready' })
    expect(result.second).toMatchObject({ status: 'ready' })
    expect(result).toMatchObject({ cards: SIZE.cards, problems: [] })
  } finally {
    await close()
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
})
