import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  createRandom,
  DEVICES,
  generateVault,
  type PulledCard,
  PULLED_HISTORY,
  simulatePull,
  VAULT_END,
  type VaultSize,
} from './generate-vault.ts'
import { openVault } from './open-vault.ts'
import { median, percentile } from './stats.ts'

const SIZE: VaultSize = { stories: 5, cards: 100, reviews: 1000, notesPerStory: 2, listeningSessions: 6 }
const NOW = new Date(VAULT_END)

let folder: string
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-perf-test-'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

function listFiles(root: string): string[] {
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((path) => statSync(join(root, path)).isFile())
    .map((path) => path.replaceAll('\\', '/'))
    .sort()
}

function hashVault(root: string): string {
  const hash = createHash('sha256')
  for (const path of listFiles(root)) hash.update(path).update(readFileSync(join(root, path)))
  return hash.digest('hex')
}

interface TestEvent {
  id: string
  type: string
  card?: string
  target?: string
  at: string
}

function readEvents(root: string): TestEvent[] {
  return listFiles(root)
    .filter((path) => path.endsWith('.jsonl'))
    .flatMap((path) => readFileSync(join(root, path), 'utf8').trimEnd().split('\n'))
    .map((line) => JSON.parse(line) as TestEvent)
}

function listCards(root: string): PulledCard[] {
  return listFiles(root)
    .filter((path) => path.includes('/cards/'))
    .map((path) => ({ path, id: path.slice(-15, -3) }))
}

function dump(index: string) {
  const db = new Database(index, { readonly: true })
  try {
    return ['items', 'events', 'schedules', 'problems'].map((table) => db.prepare(`SELECT * FROM ${table}`).all())
  } finally {
    db.close()
  }
}

describe('generateVault', () => {
  it('creates the same vault for the same seed', () => {
    generateVault(join(folder, 'a'), SIZE, 7)
    generateVault(join(folder, 'b'), SIZE, 7)
    generateVault(join(folder, 'c'), SIZE, 8)
    expect(hashVault(join(folder, 'a'))).toBe(hashVault(join(folder, 'b')))
    expect(hashVault(join(folder, 'a'))).not.toBe(hashVault(join(folder, 'c')))
  })

  it('creates the exact amounts, over 24 months and two devices', () => {
    generateVault(folder, SIZE)
    const files = listFiles(folder)
    const events = readEvents(folder)
    const undos = events.filter((event) => event.type === 'undo')
    expect(files.filter((path) => path.endsWith('/story.md'))).toHaveLength(SIZE.stories)
    expect(files.filter((path) => path.includes('/cards/'))).toHaveLength(SIZE.cards)
    expect(undos.length).toBeGreaterThan(0)
    expect(events.filter((event) => event.type === 'review').length - undos.length).toBe(SIZE.reviews)
    expect(new Set(events.map((event) => event.id)).size).toBe(events.length)

    const history = files.filter((path) => path.startsWith('history/'))
    expect(new Set(history.map((path) => path.split('/')[1])).size).toBe(24)
    expect(new Set(history.map((path) => path.split('/')[2]))).toEqual(new Set(DEVICES.map((id) => `${id}.jsonl`)))
  })
})

describe('openVault', () => {
  const index = () => join(folder, 'index.sqlite')
  const vault = () => join(folder, 'vault')
  const open = (path = index()) => openVault(vault(), path, NOW)

  it('reads everything once and nothing when no file changed', async () => {
    generateVault(vault(), SIZE)
    const first = await open()
    expect(first.changedFiles).toBe(first.files)
    expect(first.problems).toBe(0)
    expect(first.scheduledCards + first.newCards).toBe(SIZE.cards)

    const second = await open()
    expect(second).toMatchObject({ changedFiles: 0, scheduledCards: 0, dueToday: first.dueToday })
  })

  it('RN-48: an updated index equals one rebuilt from the files', async () => {
    generateVault(vault(), SIZE)
    await open()

    simulatePull(vault(), listCards(vault()).slice(0, 10), createRandom(3))
    const undone = readEvents(vault()).find((event) => event.type === 'review' && event.card !== undefined)
    const history = join(vault(), PULLED_HISTORY)
    const undo = { id: 'undo00000000', type: 'undo', target: undone?.id, at: '2026-11-30T23:30:00-03:00' }
    writeFileSync(history, `${readFileSync(history, 'utf8')}${JSON.stringify(undo)}\n`)
    rmSync(join(vault(), listCards(vault())[20]?.path ?? ''))

    const updated = await open()
    expect(updated.changedFiles).toBe(12)
    await open(join(folder, 'rebuilt.sqlite'))
    expect(dump(index())).toEqual(dump(join(folder, 'rebuilt.sqlite')))
  })

  it('RN-52: reports a file with a git conflict and keeps the rest', async () => {
    generateVault(vault(), SIZE)
    const card = join(vault(), listCards(vault())[0]?.path ?? '')
    writeFileSync(card, `<<<<<<< HEAD\n${readFileSync(card, 'utf8')}`)
    expect((await open()).problems).toBe(1)
  })
})

describe('stats', () => {
  it('calculates the median and the nearest-rank percentile', () => {
    const values = [10, 1, 9, 2, 8, 3, 7, 4, 6, 5]
    expect(median(values)).toBe(5.5)
    expect(median([3, 1, 2])).toBe(2)
    expect(percentile(values, 95)).toBe(10)
    expect(percentile(values, 50)).toBe(5)
  })
})
