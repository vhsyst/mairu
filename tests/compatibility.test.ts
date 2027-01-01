import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { describeVault } from '../scripts/compat/describe-vault'
import type { ItemKind, StoredItem, VaultItem } from '../src/application/ports'
import { runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { VaultFiles } from '../src/infrastructure/vault/vault-files'
import { OpenVault } from '../src/main/open-vault'

/** Uma pasta por versão publicada, gravada por ela com `npm run compat:vault`. Nunca as refaça. */
const VERSIONS = join(import.meta.dirname, 'vaults')
const EXTRA = 'mantido: "sim"'

let folder: string
let root: string

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-compat-'))
  root = join(folder, 'vault')
})
afterEach(() => rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }))

/** Cada pasta e o conteúdo exato de cada arquivo. */
function snapshot(): Record<string, string> {
  const paths = readdirSync(root, { recursive: true, encoding: 'utf8' }).sort()
  return Object.fromEntries(
    paths.map((path) => {
      const file = join(root, path)
      return [path, statSync(file).isDirectory() ? 'folder' : readFileSync(file).toString('base64')]
    }),
  )
}

/** Uma mudança pequena em cada tipo de item, como a de uma tela de edição. */
function edit(item: StoredItem): VaultItem {
  switch (item.kind) {
    case 'story':
      return { kind: item.kind, value: { ...item.value, title: 'Editado' } }
    case 'translation':
      return { kind: item.kind, value: { ...item.value, parts: item.value.parts.map((part) => ({ ...part, text: 'Editado' })) } }
    case 'note':
      return { kind: item.kind, value: { ...item.value, text: 'Editado' } }
    case 'deck':
      return { kind: item.kind, value: { ...item.value, name: 'Editado' } }
    case 'card':
      return { kind: item.kind, value: { ...item.value, back: 'Editado' } }
    case 'listening':
      return { kind: item.kind, value: { ...item.value, notes: 'Editado' } }
  }
}

describe.each(readdirSync(VERSIONS))('vault from version %s', (version) => {
  beforeEach(() => cpSync(join(VERSIONS, version, 'vault'), root, { recursive: true }))

  it('RN-55: opens without problems, with the same content, schedules and progress, and no byte changes', async () => {
    const before = snapshot()
    const indexes: VaultIndex[] = []
    const vaults = new OpenVault({
      dataFolder: join(folder, 'data'),
      computer: 'DESKTOP',
      version: '0.1.0',
      runBackup: runBackupTask,
      createIndex: (dataFolder, path) => {
        const index = new VaultIndex(path, indexPathOf(dataFolder, path), syncIndex)
        indexes.push(index)
        return index
      },
      moveToTrash: () => Promise.reject(new Error('unexpected')),
      onChange: () => {},
    })
    try {
      await vaults.open(root)
      expect(vaults.state).toMatchObject({ current: { path: root }, problem: null })
      await vaults.refresh()

      const shown = await describeVault(vaults.parts!.index)
      expect(shown.problems).toEqual([])
      // Um campo novo e opcional pode aparecer a mais. Nada do que a versão antiga lia pode mudar.
      expect(shown).toMatchObject(JSON.parse(readFileSync(join(VERSIONS, version, 'expected.json'), 'utf8')))
    } finally {
      for (const index of indexes) await index.close()
    }
    expect(snapshot()).toEqual(before)
  })

  it('RN-55: editing any item keeps the fields it does not know', async () => {
    const files = new VaultFiles(root)
    const contents = await files.readAll()
    if (contents.status !== 'ready') throw new Error('The vault does not open')
    const kinds = new Set<ItemKind>()
    for (const { path, kind } of contents.items) {
      const file = join(root, path)
      writeFileSync(file, readFileSync(file, 'utf8').replace('---\n', `---\n${EXTRA}\n`))
      const stored = await files.read(path)
      if (stored.status !== 'ready') throw new Error(`Cannot read ${path}`)

      expect(await files.save(stored.item, edit(stored.item)), path).toMatchObject({ status: 'saved' })
      const text = readFileSync(file, 'utf8')
      expect(text, path).toContain(EXTRA)
      expect(text, path).toContain('Editado')
      kinds.add(kind)
    }
    // A tradução existe desde a 0.3.0.
    kinds.delete('translation')
    expect([...kinds].sort()).toEqual(['card', 'deck', 'listening', 'note', 'story'])
  })

  it('RN-55: editing the settings keeps the fields it does not know', async () => {
    const file = join(root, 'mairu.json')
    const settings = JSON.parse(readFileSync(file, 'utf8'))
    const changed = { ...settings, extra: [1], review: { ...settings.review, extra: true } }
    writeFileSync(file, JSON.stringify(changed))
    const files = new VaultFiles(root)
    const stored = await files.readVault()
    if (stored.status !== 'ready') throw new Error('The vault does not open')

    const { revision, value } = stored.vault
    expect(await files.saveVault(revision, { ...value, name: 'Editado' })).toMatchObject({ status: 'saved' })
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ ...changed, name: 'Editado' })
  })
})
