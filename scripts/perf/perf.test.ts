import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEVICES, generateVault, type VaultSize } from './generate-vault.ts'
import { median, percentile } from './stats.ts'

const SIZE: VaultSize = { stories: 5, cards: 100, reviews: 1000, notesPerStory: 2, listeningSessions: 6 }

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

describe('stats', () => {
  it('calculates the median and the nearest-rank percentile', () => {
    const values = [10, 1, 9, 2, 8, 3, 7, 4, 6, 5]
    expect(median(values)).toBe(5.5)
    expect(median([3, 1, 2])).toBe(2)
    expect(percentile(values, 95)).toBe(10)
    expect(percentile(values, 50)).toBe(5)
  })
})
