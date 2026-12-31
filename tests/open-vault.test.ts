import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { OpenVault } from '../src/main/open-vault'
import type { VaultsState } from '../src/shared/ipc'

let folder: string
let indexes: VaultIndex[]
let states: VaultsState[]

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-open-vault-'))
  indexes = []
  states = []
})
afterEach(async () => {
  for (const index of indexes) await index.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

/** Uma execução do app. Chamar de novo simula fechar e reabrir. */
function launch(): OpenVault {
  const vaults = new OpenVault({
    dataFolder: join(folder, 'data'),
    computer: 'DESKTOP',
    version: '0.1.0',
    runBackup: runBackupTask,
    createIndex: (dataFolder, root) => {
      const index = new VaultIndex(root, indexPathOf(dataFolder, root), syncIndex)
      indexes.push(index)
      return index
    },
    moveToTrash: () => Promise.reject(new Error('unexpected')),
    onChange: (state) => states.push(state),
  })
  return vaults
}

const makeFolder = (name: string) => {
  const path = join(folder, name)
  mkdirSync(path)
  return path
}
const settingsOf = (root: string) => JSON.parse(readFileSync(join(root, 'mairu.json'), 'utf8'))
const changeSettings = (root: string, change: object) =>
  writeFileSync(join(root, 'mairu.json'), JSON.stringify({ ...settingsOf(root), ...change }))

async function withTwoVaults() {
  const vaults = launch()
  const [english, french] = [makeFolder('english'), makeFolder('french')]
  await vaults.create(english, 'Inglês')
  await vaults.create(french, 'Francês')
  return { vaults, english, french }
}

describe('creating', () => {
  it('RF-48: creates the vault with the default settings and opens it', async () => {
    const vaults = launch()
    const root = makeFolder('english')
    expect(await vaults.create(root, '  Inglês ')).toEqual({ status: 'created' })
    expect(settingsOf(root)).toMatchObject({ format: 1, name: 'Inglês', review: { newPerDay: 10, retention: 0.9 } })
    expect(vaults.state).toMatchObject({ current: { path: root, name: 'Inglês' }, opening: null, problem: null })
    expect(vaults.parts?.index.cards()).toEqual([])
  })

  it('accepts a repository that was just cloned, without touching its files', async () => {
    const root = makeFolder('clone')
    mkdirSync(join(root, '.git'))
    writeFileSync(join(root, '.gitattributes'), 'mine')
    writeFileSync(join(root, 'README.md'), '# Inglês')
    expect(await launch().create(root, 'Inglês')).toEqual({ status: 'created' })
    expect(readFileSync(join(root, '.gitattributes'), 'utf8')).toBe('mine')
  })

  it('refuses a folder with other files, a vault, a missing folder and an empty name', async () => {
    const vaults = launch()
    const occupied = makeFolder('documents')
    writeFileSync(join(occupied, 'taxes.txt'), '')
    const vault = makeFolder('vault')
    await vaults.create(vault, 'Inglês')
    const before = settingsOf(vault)

    expect(await vaults.create(occupied, 'X')).toEqual({ status: 'refused', reason: 'folder-occupied' })
    expect(await vaults.create(vault, 'X')).toEqual({ status: 'refused', reason: 'already-a-vault' })
    expect(await vaults.create(join(folder, 'none'), 'X')).toEqual({ status: 'refused', reason: 'folder-missing' })
    expect(await vaults.create(makeFolder('new'), '  ')).toEqual({ status: 'refused', reason: 'empty-name' })
    expect(readdirSync(occupied)).toEqual(['taxes.txt'])
    expect(settingsOf(vault)).toEqual(before)
  })
})

describe('opening and switching', () => {
  it('RN-45, RN-46: keeps only one vault open', async () => {
    const { vaults, english, french } = await withTwoVaults()
    expect(vaults.state.current?.path).toBe(french)
    const frenchIndex = vaults.parts!.index

    await vaults.open(english)
    expect(vaults.parts?.root).toBe(english)
    expect(vaults.state.recent.map(({ name }) => name)).toEqual(['Inglês', 'Francês'])
    expect(() => frenchIndex.cards()).toThrow()
  })

  it('RN-46: reopens the last used vault', async () => {
    const { vaults, english } = await withTwoVaults()
    await vaults.open(english)
    const next = launch()
    await next.start()
    // A tela já sabe que ele está abrindo, sem passar pelo Início.
    expect(next.state.opening?.path).toBe(english)
    await expect.poll(() => next.state.current).toEqual({ path: english, name: 'Inglês' })
  })

  it('RN-47: opens a copy of the folder as it is', async () => {
    const { vaults, english } = await withTwoVaults()
    const copy = join(folder, 'copy')
    cpSync(english, copy, { recursive: true })
    await vaults.open(copy)
    expect(vaults.state.current).toEqual({ path: copy, name: 'Inglês' })
    expect(settingsOf(copy)).toEqual(settingsOf(english))
  })

  it('RN-53: removing from the list keeps the folder', async () => {
    const { vaults, english, french } = await withTwoVaults()
    await vaults.removeRecent(english)
    expect(vaults.state.recent).toEqual([{ path: french, name: 'Francês' }])
    expect(existsSync(join(english, 'mairu.json'))).toBe(true)
  })

  it('opens the last of two requests made in a row', async () => {
    const { vaults, english, french } = await withTwoVaults()
    await Promise.all([vaults.open(english), vaults.open(french)])
    expect(vaults.state).toMatchObject({ current: { path: french }, opening: null })
  })
})

describe('problems', () => {
  it('RN-54: refuses a newer format and keeps the current vault open', async () => {
    const { vaults, english, french } = await withTwoVaults()
    changeSettings(english, { format: 2 })
    await vaults.open(english)
    expect(vaults.state).toMatchObject({
      current: { path: french },
      opening: null,
      problem: { path: english, name: 'Inglês', reason: 'newer-format' },
    })
    expect(vaults.parts?.index.cards()).toEqual([])
    vaults.dismissProblem()
    expect(vaults.state.problem).toBeNull()
  })

  it('tells a missing folder from a folder that is not a vault', async () => {
    const vaults = launch()
    await vaults.open(join(folder, 'none'))
    expect(vaults.state.problem?.reason).toBe('folder-missing')
    await vaults.open(makeFolder('empty'))
    expect(vaults.state.problem?.reason).toBe('not-a-vault')
    expect(vaults.state.recent).toEqual([])
  })

  it('keeps a vault in the list when its folder is gone, and opens it when it is back', async () => {
    const { french } = await withTwoVaults()
    renameSync(french, `${french}-away`)
    const next = launch()
    await next.start()
    await expect.poll(() => next.state.problem?.reason).toBe('folder-missing')
    expect(next.state.recent[0]?.path).toBe(french)

    renameSync(`${french}-away`, french)
    await next.open(french)
    expect(next.state).toMatchObject({ current: { path: french }, problem: null })
  })

  it('shows an unexpected failure and leaves no vault half open', async () => {
    const root = makeFolder('english')
    await launch().create(root, 'Inglês')
    const vaults = new OpenVault({
      dataFolder: join(folder, 'data'),
      computer: 'DESKTOP',
      version: '0.1.0',
      runBackup: runBackupTask,
      createIndex: (_data, path) =>
        new VaultIndex(path, join(folder, 'broken.sqlite'), () => Promise.reject(new Error('disk full'))),
      moveToTrash: () => Promise.reject(new Error('unexpected')),
      onChange: () => {},
    })
    await vaults.open(root)
    expect(vaults.state).toMatchObject({
      current: null,
      opening: null,
      problem: { reason: 'unexpected', detail: 'disk full' },
    })
    expect(vaults.parts).toBeNull()
  })
})

describe('changes made outside the app', () => {
  it('RF-51: sees a new name when the window is focused again', async () => {
    const { vaults, french } = await withTwoVaults()
    changeSettings(french, { name: 'Français' })
    await vaults.refresh()
    expect(vaults.state.current?.name).toBe('Français')
    expect(vaults.state.recent[0]?.name).toBe('Français')
  })

  it('RN-52: closes the vault on a conflict in mairu.json, and never writes to it', async () => {
    const { vaults, french } = await withTwoVaults()
    const good = readFileSync(join(french, 'mairu.json'), 'utf8')
    const conflict = `<<<<<<< HEAD\n${good}=======\n${good}>>>>>>> other\n`
    writeFileSync(join(french, 'mairu.json'), conflict)
    await vaults.refresh()
    expect(vaults.state).toMatchObject({ current: null, problem: { path: french, reason: 'git-conflict' } })
    expect(readFileSync(join(french, 'mairu.json'), 'utf8')).toBe(conflict)

    writeFileSync(join(french, 'mairu.json'), good)
    await vaults.open(french)
    expect(vaults.state).toMatchObject({ current: { path: french }, problem: null })
  })
})
