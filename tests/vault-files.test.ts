import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { generateVault } from '../scripts/perf/generate-vault'
import type { StoredItem } from '../src/application/ports'
import { VaultFiles } from '../src/infrastructure/vault/vault-files'

let root: string
let vault: VaultFiles
let items: StoredItem[]

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'mairu-round-trip-'))
  generateVault(root, { stories: 5, cards: 40, reviews: 50, notesPerStory: 3, listeningSessions: 10 })
  vault = new VaultFiles(root)
  const contents = await vault.readAll()
  if (contents.status !== 'ready') throw new Error(contents.problem.reason)
  expect(contents.problems).toEqual([])
  items = contents.items
})

afterAll(() => rmSync(root, { recursive: true, force: true }))

it('reads every item of a whole vault and saves it without changing a byte', async () => {
  expect(items).toHaveLength(5 + 5 + 40 + 5 * 3 + 10)
  for (const item of items) {
    const before = readFileSync(join(root, item.path))
    expect(await vault.save(item, structuredClone(item))).toMatchObject({ status: 'saved' })
    expect(readFileSync(join(root, item.path)).equals(before)).toBe(true)
  }
})
