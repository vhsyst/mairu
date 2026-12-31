import { createHash } from 'node:crypto'
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEVICES, generateVault, VAULT_END } from '../scripts/perf/generate-vault'
import type { HistoryEvent, ReviewEvent } from '../src/domain/history/history-event'
import { mergeHistory } from '../src/domain/history/merge-history'
import { buildDailyQueue } from '../src/domain/review/daily-queue'
import { createScheduler } from '../src/domain/review/schedule'
import { studyDayOf } from '../src/domain/review/study-day'
import type { Vault } from '../src/domain/vaults/vault'
import { indexPathOf, removeOldIndex } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { HistoryFiles } from '../src/infrastructure/vault/history-files'
import { VaultFiles } from '../src/infrastructure/vault/vault-files'

const SIZE = { stories: 4, cards: 60, reviews: 500, notesPerStory: 2, listeningSessions: 6 }
const OLD_HISTORY = `history/2026-11/${DEVICES[0]}.jsonl`
const OTHER_HISTORY = `history/2026-11/${DEVICES[1]}.jsonl`
const AT = '2026-11-30T20:00:00.000-03:00'

let folder: string
let root: string
let index: VaultIndex
let opened: VaultIndex[]

const createIndex = (name = 'index', vault = root) => {
  const created = new VaultIndex(vault, join(folder, `${name}.sqlite`), syncIndex)
  opened.push(created)
  return created
}

/** Data antiga e diferente a cada vez: um arquivo recém-alterado é sempre relido. */
let clock = 0
const age = (path: string) => utimesSync(join(root, path), 1_700_000_000, 1_700_000_000 + ++clock)
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const write = (path: string, content: string) => {
  writeFileSync(join(root, path), content)
  age(path)
}
const append = (path: string, ...events: HistoryEvent[]) => {
  appendFileSync(join(root, path), events.map((event) => `${JSON.stringify(event)}\n`).join(''))
  age(path)
}
const listFiles = () =>
  readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((path) => statSync(join(root, path)).isFile())
    .map((path) => path.replaceAll('\\', '/'))
    .sort()
const listCards = () => listFiles().filter((path) => path.includes('/cards/'))
const idOf = (path: string) => path.slice(-15, -3)
const hashVault = () => {
  const hash = createHash('sha256')
  for (const path of listFiles()) hash.update(path).update(readFileSync(join(root, path)))
  return hash.digest('hex')
}
const review = (id: string, card: string, rating: ReviewEvent['rating'] = 3, at = AT): ReviewEvent => ({
  id: id.padEnd(12, '0'),
  type: 'review',
  card,
  rating,
  at,
})
const undo = (id: string, target: string): HistoryEvent => ({
  id: id.padEnd(12, '0'),
  type: 'undo',
  target: target.padEnd(12, '0'),
  at: AT,
})

/** O índice inteiro, menos as datas dos arquivos. */
function dump(name: string) {
  const db = new Database(join(folder, `${name}.sqlite`), { readonly: true })
  try {
    const tables = ['meta', 'items', 'events', 'schedules', 'problems']
    // O `rowid` muda ao refazer, e o que importa é o texto de cada arquivo.
    const texts = 'SELECT path, name, body FROM texts JOIN items ON items.rowid = texts.rowid'
    const orphans = 'SELECT rowid FROM texts WHERE rowid NOT IN (SELECT rowid FROM items)'
    return [...tables.map((table) => `SELECT * FROM ${table}`), texts, orphans].map((sql) =>
      db.prepare(sql).all().map((row) => JSON.stringify(row)).sort(),
    )
  } finally {
    db.close()
  }
}

async function expectSameAsRebuilt() {
  await createIndex('rebuilt').rebuild()
  expect(dump('index')).toEqual(dump('rebuilt'))
}

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-index-'))
  root = join(folder, 'vault')
  opened = []
  generateVault(root, SIZE)
  for (const path of listFiles()) age(path)
  index = createIndex()
})

afterEach(async () => {
  for (const created of opened) await created.close()
  rmSync(folder, { recursive: true, force: true })
})

describe('sync', () => {
  it('RN-48: shows exactly what the files say, and never changes them', async () => {
    const before = hashVault()
    expect(await index.sync()).toMatchObject({ status: 'ready', vault: { value: { name: 'Vault de teste' } } })

    const contents = await new VaultFiles(root).readAll()
    if (contents.status !== 'ready') throw new Error(contents.problem.reason)
    const byPath = (a: { path: string }, b: { path: string }) => (a.path < b.path ? -1 : 1)
    const kinds = ['story', 'note', 'deck', 'card', 'listening'] as const
    const items = kinds.flatMap((kind) => index.items(kind))
    expect(items.sort(byPath)).toEqual(contents.items.sort(byPath))
    expect(index.problems()).toEqual([])

    const files = await new HistoryFiles(root, DEVICES[0]).readAll()
    const reviews = mergeHistory(files.map(({ events }) => events)).filter((event) => event.type === 'review')
    const scheduler = await createScheduler(contents.vault.value.review)
    expect(index.cards()).toHaveLength(SIZE.cards)
    for (const card of index.cards()) {
      const schedule = scheduler.scheduleOf(reviews.filter((event) => event.card === card.id))
      expect(card.schedule).toEqual(schedule)
      expect(index.scheduleOf(card.id)).toEqual(schedule)
    }
    expect(hashVault()).toBe(before)
  })

  it('reads nothing when no file changed', async () => {
    const first = await index.sync()
    expect(first).toMatchObject({ changedFiles: listFiles().length - 1 })
    expect(await index.sync()).toMatchObject({ changedFiles: 0, scheduledCards: 0 })
    const reopened = createIndex()
    expect(await reopened.sync()).toMatchObject({ changedFiles: 0, scheduledCards: 0 })
  })

  it('RN-48: deleting the index and opening again shows the same data', async () => {
    await index.sync()
    const today = studyDayOf(new Date(VAULT_END).toISOString(), '04:00')
    const show = (from: VaultIndex) => [
      from.items('card'),
      from.cards(),
      from.problems(),
      buildDailyQueue(from.cards(), { today, newPerDay: 10 }),
    ]
    const before = show(index)
    await index.close()
    rmSync(join(folder, 'index.sqlite'))
    const reopened = createIndex()
    await reopened.sync()
    expect(show(reopened)).toEqual(before)
  })

  it('RN-48, RF-51: an updated index equals one rebuilt from the files', async () => {
    await index.sync()
    const cards = listCards()

    write(cards[0]!, read(cards[0]!).replace('<!-- back -->', 'edited\n\n<!-- back -->'))
    rmSync(join(root, cards[1]!))
    write(cards[2]!, `<<<<<<< HEAD\n${read(cards[2]!)}`)
    write(cards[3]!.replace(idOf(cards[3]!), 'copy00000000'), read(cards[3]!))
    append(OTHER_HISTORY, review('new', idOf(cards[4]!)), review('gone', idOf(cards[1]!)))
    const line = read(OLD_HISTORY)
      .split('\n')
      .find((text) => text.includes('"review"'))
    append(OTHER_HISTORY, undo('undo', (JSON.parse(line!) as ReviewEvent).id))
    appendFileSync(join(root, OLD_HISTORY), 'not json\n')
    age(OLD_HISTORY)

    expect(await index.sync()).toMatchObject({ status: 'ready', changedFiles: 6 })
    expect(index.problems().map(({ reason }) => reason).sort()).toEqual([
      'duplicate-id',
      'duplicate-id',
      'git-conflict',
      'invalid-json',
    ])
    await expectSameAsRebuilt()
  })

  it('RN-52: a fixed file leaves the list of problems and comes back', async () => {
    const card = listCards()[0]!
    const content = read(card)
    write(card, `<<<<<<< HEAD\n${content}`)
    await index.sync()
    expect(index.problems()).toEqual([{ path: card, reason: 'git-conflict', detail: null }])
    expect(index.cards()).toHaveLength(SIZE.cards - 1)

    write(card, content)
    await index.sync()
    expect(index.problems()).toEqual([])
    expect(index.item(idOf(card))).toMatchObject({ path: card })
    await expectSameAsRebuilt()
  })

  it('hides every copy of a repeated id, and shows the item again when one copy is left', async () => {
    const card = listCards()[0]!
    const copy = card.replace(idOf(card), 'copy00000000')
    write(copy, read(card))
    await index.sync()
    expect(index.problems().map(({ path }) => path).sort()).toEqual([card, copy].sort())
    expect(index.item(idOf(card))).toBeNull()
    expect(index.cards().map(({ id }) => id)).not.toContain(idOf(card))

    rmSync(join(root, copy))
    await index.sync()
    expect(index.problems()).toEqual([])
    expect(index.item(idOf(card))).toMatchObject({ path: card })
  })

  it('RN-49: an undo from another device counts, even before its review arrives', async () => {
    const card = idOf(listCards()[0]!)
    await index.sync()
    const before = index.scheduleOf(card)

    append(OTHER_HISTORY, undo('u1', 'e1'))
    await index.sync()
    append(OLD_HISTORY, review('e1', card, 1))
    await index.sync()
    expect(index.scheduleOf(card)).toEqual(before)
    await expectSameAsRebuilt()
  })

  it('RN-50: finds the events of each story, in order, wherever they are', async () => {
    await index.sync()
    const files = await new HistoryFiles(root, DEVICES[0]).readAll()
    const events = mergeHistory(files.map(({ events }) => events)).filter((event) => event.type !== 'review')
    const { id } = index.items('story')[0]!.value
    expect(events.length).toBeGreaterThan(0)
    expect(index.storyEvents(id)).toEqual(events.filter((event) => event.story === id))
    expect([...index.allStoryEvents().values()].flat()).toHaveLength(events.length)

    // Um id repetido em outro arquivo, com data anterior, vale no lugar do primeiro.
    const finished = { id: 'finish000000', type: 'story_finished', story: id, at: AT } as const
    append(OLD_HISTORY, finished)
    append(OTHER_HISTORY, { ...finished, at: '2026-11-30T19:00:00.000-03:00' })
    await index.sync()
    expect(index.storyEvents(id).filter((event) => event.id === finished.id)).toMatchObject([
      { at: '2026-11-30T19:00:00.000-03:00' },
    ])
    expect(index.storyEvents('zzzzzzzzzzzz')).toEqual([])
    await expectSameAsRebuilt()
  })

  it('RN-50: recalculates every card touched by a repeated event id', async () => {
    const [first, second, third] = listCards().map(idOf)
    const later = '2026-11-30T21:00:00.000-03:00'
    append(OLD_HISTORY, review('e1', first!, 1, later), review('e2', third!, 1))
    await index.sync()
    expect(index.scheduleOf(first!)?.lastRating).toBe(1)

    // A cópia mais antiga vence, e é de outro card.
    append(OTHER_HISTORY, review('e1', second!, 1, AT))
    await index.sync()
    expect(index.scheduleOf(first!)?.lastReviewAt).not.toBe(later)
    expect(index.scheduleOf(second!)?.lastRating).toBe(1)
    await expectSameAsRebuilt()

    // O mesmo com um `undo`: a cópia que vence muda a revisão anulada.
    append(OLD_HISTORY, { ...undo('u1', 'e2'), at: later })
    await index.sync()
    append(OTHER_HISTORY, undo('u1', 'e1'))
    await index.sync()
    expect(index.scheduleOf(third!)?.lastRating).toBe(1)
    await expectSameAsRebuilt()
  })

  it('reads a file changed moments ago again, even with the same size and date', async () => {
    const card = listCards()[0]!
    const now = new Date()
    writeFileSync(join(root, card), read(card).replace('.', '!'))
    utimesSync(join(root, card), now, now)
    await index.sync()
    writeFileSync(join(root, card), read(card).replace('!', '?'))
    utimesSync(join(root, card), now, now)
    expect(await index.sync()).toMatchObject({ changedFiles: 1 })
    expect(JSON.stringify(index.item(idOf(card)))).toContain('?')
  })

  it('keeps the previous index when the update fails halfway', async () => {
    await index.sync()
    const before = dump('index')
    const db = new Database(join(folder, 'index.sqlite'))
    db.exec("CREATE TRIGGER fail BEFORE INSERT ON schedules BEGIN SELECT RAISE(ABORT, 'stopped'); END")
    append(OTHER_HISTORY, review('e1', idOf(listCards()[0]!)))
    await expect(index.sync()).rejects.toThrow('stopped')
    expect(dump('index')).toEqual(before)

    db.exec('DROP TRIGGER fail')
    db.close()
    expect(await index.sync()).toMatchObject({ changedFiles: 1, scheduledCards: 1 })
    await expectSameAsRebuilt()
  })
})

describe('mairu.json', () => {
  const change = (update: (vault: Vault) => void) => {
    const vault = JSON.parse(read('mairu.json')) as Vault
    update(vault)
    write('mairu.json', JSON.stringify(vault))
  }

  it('RN-50: recalculates everything when the review settings change', async () => {
    await index.sync()
    const reviewed = index.cards().filter(({ schedule }) => schedule).length
    for (const update of [
      (vault: Vault) => void (vault.review.retention = 0.8),
      (vault: Vault) => void (vault.review.dayStart = '06:00'),
    ]) {
      change(update)
      expect(await index.sync()).toMatchObject({ changedFiles: 0, scheduledCards: reviewed })
      await expectSameAsRebuilt()
    }
    change((vault) => (vault.review.newPerDay = 3))
    expect(await index.sync()).toMatchObject({
      scheduledCards: 0,
      vault: { value: { review: { newPerDay: 3 } } },
    })
  })

  it('RN-54: is not usable when mairu.json has a problem', async () => {
    await index.sync()
    change((vault) => Object.assign(vault, { format: 99 }))
    expect(await index.sync()).toMatchObject({ status: 'problem', problem: { reason: 'newer-format' } })
    expect(() => index.cards()).toThrow()
  })

  it('refuses FSRS weights that cannot be used', async () => {
    change((vault) => (vault.review.weights = Array<number>(34).fill(-1e308)))
    expect(await index.sync()).toEqual({
      status: 'problem',
      problem: { path: 'mairu.json', reason: 'invalid-field', detail: 'review.weights' },
    })
  })

  it('starts over when another vault takes the same folder', async () => {
    await index.sync()
    change((vault) => (vault.id = 'other0000000'))
    expect(await index.sync()).toMatchObject({ changedFiles: listFiles().length - 1 })
  })
})

describe('the index file', () => {
  it('is rebuilt when damaged', async () => {
    await index.sync()
    const cards = index.cards()
    await index.close()
    writeFileSync(join(folder, 'index.sqlite'), 'this is not a database, but it is long enough to look like one')
    expect(await index.sync()).toMatchObject({ status: 'ready' })
    expect(index.cards()).toEqual(cards)
  })

  it('is rebuilt when it comes from another version', async () => {
    await index.sync()
    await index.close()
    const db = new Database(join(folder, 'index.sqlite'))
    db.exec('DROP TABLE items; CREATE TABLE old (a); PRAGMA user_version = 999')
    db.close()
    expect(await index.sync()).toMatchObject({ changedFiles: listFiles().length - 1 })
    await expectSameAsRebuilt()
  })

  it('lives outside the vault, with one file per vault', () => {
    const path = indexPathOf(folder, root)
    expect(path.startsWith(join(folder, 'indexes'))).toBe(true)
    expect(indexPathOf(folder, join(root, '..', 'vault'))).toBe(path)
    expect(indexPathOf(folder, `${root}2`)).not.toBe(path)
    expect(existsSync(join(root, 'indexes'))).toBe(false)
  })

  it('leaves the file name of the 0.1.0 free, because it cannot rebuild an index with the search table', () => {
    const old = indexPathOf(folder, root).replace('-2.sqlite', '.sqlite')
    mkdirSync(join(folder, 'indexes'))
    writeFileSync(old, '')
    writeFileSync(indexPathOf(folder, root), '')
    removeOldIndex(folder, root)
    expect([existsSync(old), existsSync(indexPathOf(folder, root))]).toEqual([false, true])
  })
})

describe('changes made by the app', () => {
  it('RN-48: adds saved items and events, as the files would', async () => {
    const files = new VaultFiles(root)
    const history = new HistoryFiles(root, DEVICES[0])
    await index.sync()

    const card = index.items('card')[0]!
    const saved = await files.save(card, { kind: 'card', value: { ...card.value, front: 'New front' } })
    if (saved.status !== 'saved') throw new Error(saved.status)
    await index.saveItem(saved.stored)
    expect(index.item(card.value.id)).toEqual(saved.stored)

    const before = index.scheduleOf(card.value.id)
    const answer = async (event: HistoryEvent) => {
      const result = await history.append(event)
      if (result.status !== 'saved') throw new Error(result.status)
      await index.addEvent(result.path, event)
    }
    await answer(review('e1', card.value.id, 1, '2026-12-05T10:00:00.000-03:00'))
    expect(index.scheduleOf(card.value.id)).toMatchObject({ lastRating: 1 })
    await expectSameAsRebuilt()

    await answer({ ...undo('u1', 'e1'), at: '2026-12-05T10:00:01.000-03:00' })
    expect(index.scheduleOf(card.value.id)).toEqual(before)
    await index.sync()
    await expectSameAsRebuilt()
  })

  it('waits for a running update before saving, and joins updates that did not start', async () => {
    let running = 0
    const slow = new VaultIndex(root, join(folder, 'slow.sqlite'), async (request, onProgress) => {
      expect(++running).toBe(1)
      const outcome = await syncIndex(request, onProgress)
      running--
      return outcome
    })
    opened.push(slow)
    const first = slow.sync()
    const card = idOf(listCards()[0]!)
    // Ainda não há índice: só funciona porque espera.
    const added = slow.addEvent(OLD_HISTORY, review('e1', card, 1, '2026-12-05T10:00:00.000-03:00'))
    expect(slow.sync()).toBe(first)
    await Promise.all([first, added])
    expect(slow.scheduleOf(card)?.lastRating).toBe(1)
  })
})
