import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { describeVault } from '../scripts/compat/describe-vault'
import { type BackupTask, runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { VaultBackups } from '../src/infrastructure/backups/vault-backups'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { OpenVault } from '../src/main/open-vault'
import type { VaultsState } from '../src/shared/ipc'

const SAMPLE = join(import.meta.dirname, 'vaults', '0.1.0')

let folder: string
let data: string
let root: string
let clock: Date
let states: VaultsState[]
let indexes: VaultIndex[]
/** O que cada tarefa faz antes de rodar, como falhar. */
let beforeTask: (task: BackupTask) => void | Promise<void>

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-backups-'))
  data = join(folder, 'data')
  root = join(folder, 'vault')
  cpSync(join(SAMPLE, 'vault'), root, { recursive: true })
  clock = new Date('2026-12-10T09:00:00')
  states = []
  indexes = []
  beforeTask = () => {}
})
afterEach(async () => {
  for (const index of indexes) await index.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

/** Uma execução do app. */
function launch(version = '0.2.0'): OpenVault {
  return new OpenVault({
    dataFolder: data,
    computer: 'DESKTOP',
    version,
    runBackup: async (task, onProgress) => {
      await beforeTask(task)
      runBackupTask(task, onProgress)
    },
    createIndex: (dataFolder, path) => {
      const index = new VaultIndex(path, indexPathOf(dataFolder, path), syncIndex)
      indexes.push(index)
      return index
    },
    moveToTrash: () => Promise.reject(new Error('unexpected')),
    onChange: (state) => states.push(state),
    now: () => clock,
    backupSettleMs: 0,
  })
}

/** Abre o vault e espera a cópia de agora ficar completa. */
async function openAndCopy(version?: string, path = root): Promise<OpenVault> {
  const vaults = launch(version)
  await vaults.open(path)
  await expect.poll(() => vaults.state.backup?.lastAt && new Date(vaults.state.backup.lastAt)).toEqual(clock)
  return vaults
}

const vaultFolders = () => (existsSync(join(data, 'backups')) ? readdirSync(join(data, 'backups')) : [])
const backupNames = () => vaultFolders().flatMap((name) => readdirSync(join(data, 'backups', name)).sort())
const backupPath = (name: string) => join(data, 'backups', vaultFolders()[0]!, name)
const filesOf = (path: string) =>
  readdirSync(path, { recursive: true, encoding: 'utf8' })
    .filter((name) => statSync(join(path, name)).isFile())
    .map((name) => name.replaceAll('\\', '/'))
    .sort()

describe('when to copy', () => {
  it('RN-87: copies before reading the vault for the first time, and once a day after that', async () => {
    const vaults = launch()
    let indexed = true
    beforeTask = ({ type }) => {
      if (type === 'copy') indexed = existsSync(join(data, 'indexes'))
    }
    await vaults.open(root)
    expect(indexed).toBe(false)
    await expect.poll(() => vaults.state.backup).toEqual({ lastAt: '2026-12-10T09:00:00', failure: null })
    expect(backupNames()).toEqual(['2026-12-10 09h00m00 v0.2.0'])

    clock = new Date('2026-12-10T20:00:00')
    await launch().open(root)
    expect(backupNames()).toHaveLength(1)

    // Com o app aberto de um dia para o outro.
    clock = new Date('2026-12-11T08:00:00')
    await vaults.refresh()
    await expect.poll(() => vaults.state.backup?.lastAt).toBe('2026-12-11T08:00:00')
    expect(backupNames()).toHaveLength(2)
  })

  it('RN-87: the daily copy does not delay the opening', async () => {
    await openAndCopy()
    clock = new Date('2026-12-11T08:00:00')
    let release = () => {}
    beforeTask = () => new Promise<void>((resolve) => (release = resolve))
    const vaults = launch()
    await vaults.open(root)
    expect(vaults.state).toMatchObject({ current: { path: root }, backup: { lastAt: '2026-12-10T09:00:00' } })
    beforeTask = () => {}
    await expect
      .poll(() => {
        release()
        return vaults.state.backup?.lastAt
      })
      .toBe('2026-12-11T08:00:00')
  })

  it('RN-87: copies again on the same day before a new version opens the vault', async () => {
    await openAndCopy('0.2.0')
    clock = new Date('2026-12-10T10:00:00')
    await openAndCopy('0.3.0')
    expect(backupNames()).toEqual(['2026-12-10 09h00m00 v0.2.0', '2026-12-10 10h00m00 v0.3.0'])
  })

  it('RN-87: keeps the 7 most recent', async () => {
    const vaults = launch()
    for (let day = 10; day < 19; day++) {
      clock = new Date(`2026-12-${day}T09:00:00`)
      await (day === 10 ? vaults.open(root) : vaults.refresh())
      await expect.poll(() => vaults.state.backup?.lastAt).toBe(`2026-12-${day}T09:00:00`)
    }
    expect(backupNames().map((name) => name.slice(0, 10))).toEqual(
      [12, 13, 14, 15, 16, 17, 18].map((day) => `2026-12-${day}`),
    )
  })
})

describe('the copy', () => {
  it('RN-87: has the same items, schedules and progress when opened as a vault', async () => {
    await openAndCopy()
    const restored = join(folder, 'restored')
    cpSync(backupPath(backupNames()[0]!), restored, { recursive: true })

    const vaults = launch()
    await vaults.open(restored)
    expect(vaults.state).toMatchObject({ current: { path: restored }, problem: null })
    const shown = await describeVault(vaults.parts!.index)
    expect(shown).toMatchObject(JSON.parse(readFileSync(join(SAMPLE, 'expected.json'), 'utf8')))
  })

  it('RN-87: takes every text byte by byte, also broken and unknown ones, and no audio', async () => {
    const story = join(root, 'stories', 'story2000000')
    writeFileSync(join(story, 'story.md'), '<<<<<<< HEAD\r\nquebrado')
    writeFileSync(join(story, 'translation.md'), Buffer.from([0xff, 0xfe, 0x00]))
    writeFileSync(join(story, 'story.md.1234.tmp'), 'temporário')
    writeFileSync(join(story, 'voice.MP3'), 'áudio')
    const expected = filesOf(root).filter((path) => !/^audio\/|\.(tmp|MP3)$/.test(path))
    expect(expected).toContain('stories/story2000000/translation.md')

    await openAndCopy()
    const copy = backupPath(backupNames()[0]!)
    expect(filesOf(copy)).toEqual(expected)
    for (const path of expected) expect(readFileSync(join(copy, path)).equals(readFileSync(join(root, path))), path).toBe(true)
  })

  it.skipIf(process.platform === 'win32')('does not follow links, and can remove a read-only file later', async () => {
    symlinkSync(folder, join(root, 'stories', 'outside'))
    const deck = join(root, 'decks', 'vazio-deck20000000', 'deck.md')
    chmodSync(deck, 0o444)
    await openAndCopy()
    const copy = backupPath(backupNames()[0]!)
    expect(existsSync(join(copy, 'stories', 'outside'))).toBe(false)
    expect(statSync(join(copy, 'decks', 'vazio-deck20000000', 'deck.md')).mode & 0o200).toBe(0o200)
  })

  it('keeps the copies of two clones apart, and the folder when the vault is renamed', async () => {
    const clone = join(folder, 'clone')
    cpSync(root, clone, { recursive: true })
    let release = () => {}
    const released = new Promise<void>((resolve) => (release = resolve))
    // Nenhuma cópia fica completa antes de `release`, por mais lento que o computador esteja.
    beforeTask = ({ type }) => (type === 'flush' ? released : undefined)
    const vaults = launch()
    await vaults.open(root)
    await vaults.open(clone)
    // De volta ao primeiro, com a cópia dele ainda em andamento.
    await vaults.open(root)
    await expect.poll(() => vaultFolders().length).toBe(2)
    expect(backupNames().every((name) => name.startsWith('tmp-'))).toBe(true)
    release()
    await expect.poll(backupNames).toEqual(Array(2).fill('2026-12-10 09h00m00 v0.2.0'))
    expect(vaultFolders()).toHaveLength(2)

    const settings = join(clone, 'mairu.json')
    writeFileSync(settings, JSON.stringify({ ...JSON.parse(readFileSync(settings, 'utf8')), name: 'Outro nome' }))
    clock = new Date('2026-12-11T09:00:00')
    await openAndCopy(undefined, clone)
    expect(backupNames()).toHaveLength(3)
    expect(vaultFolders()).toHaveLength(2)
  })
})

describe('failures', () => {
  it('RN-87: warns, opens the vault anyway and keeps the good copies', async () => {
    await openAndCopy()
    clock = new Date('2026-12-11T09:00:00')
    beforeTask = (task) => {
      if (task.type !== 'copy') return
      // Metade copiada, e o disco enche.
      mkdirSync(task.target, { recursive: true })
      writeFileSync(join(task.target, 'mairu.json'), '{}')
      throw new Error('disk full')
    }
    const vaults = launch('0.3.0')
    await vaults.open(root)
    expect(vaults.state).toMatchObject({
      current: { path: root },
      problem: null,
      backup: { lastAt: '2026-12-10T09:00:00', failure: 'disk full' },
    })
    expect(backupNames()).toEqual(['2026-12-10 09h00m00 v0.2.0'])

    // Não insiste a cada volta à janela, mas tenta ao abrir de novo.
    beforeTask = () => {}
    await vaults.refresh()
    expect(backupNames()).toHaveLength(1)
    await openAndCopy('0.3.0')
    expect(backupNames()).toHaveLength(2)
  })

  it('RN-87: a copy interrupted halfway never counts, and is removed by the next one', async () => {
    await openAndCopy()
    const half = backupPath('tmp-2026-12-10 12h00m00 v0.2.0')
    mkdirSync(half)
    writeFileSync(join(half, 'mairu.json'), '{}')
    const backups = new VaultBackups(data, root, JSON.parse(readFileSync(join(root, 'mairu.json'), 'utf8')), runBackupTask)
    expect(await backups.list()).toEqual([{ at: '2026-12-10T09:00:00', version: '0.2.0' }])

    clock = new Date('2026-12-11T09:00:00')
    await openAndCopy()
    await expect.poll(backupNames).toEqual(['2026-12-10 09h00m00 v0.2.0', '2026-12-11 09h00m00 v0.2.0'])
  })

  it('refuses to open a copy where it is, without changing it', async () => {
    const vaults = await openAndCopy()
    const copy = backupPath(backupNames()[0]!)
    const before = filesOf(copy)
    await vaults.open(copy)
    expect(vaults.state).toMatchObject({ current: { path: root }, opening: null, problem: { reason: 'backup-copy' } })
    expect(filesOf(copy)).toEqual(before)
    expect(vaults.state.recent.map(({ path }) => path)).toEqual([root])
  })
})
