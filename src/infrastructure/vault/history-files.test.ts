import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { HistoryEvent, ReviewEvent } from '../../domain/history/history-event'
import { mergeHistory } from '../../domain/history/merge-history'
import { HistoryFiles } from './history-files'
import { VaultFiles } from './vault-files'

const DEVICE = 'd1a2b3c4e5f6'
const OTHER_DEVICE = 'd9z8y7x6w5v4'
const PATH = `history/2026-12/${DEVICE}.jsonl`
const OTHER_PATH = `history/2026-12/${OTHER_DEVICE}.jsonl`

const review = (id: string, at = '2026-12-28T10:33:05.123-03:00'): ReviewEvent => ({
  id: id.padEnd(12, '0'),
  type: 'review',
  card: 'c5d6e7f8g9h0',
  rating: 3,
  at,
})
const lineOf = (event: HistoryEvent) => JSON.stringify(event)

let root: string
let history: HistoryFiles

const write = (path: string, content: string | Buffer) => {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), content)
}
const disk = (path: string) => readFileSync(join(root, path), 'utf8')

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'mairu-history-'))
  history = new HistoryFiles(root, DEVICE)
  await new VaultFiles(root).createVault({
    id: 'v8k2m4x7q1zt',
    name: 'Inglês',
    review: { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null },
  })
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('append', () => {
  it('RN-23: writes one line per event, in the format of the documentation', async () => {
    const event = review('e1')
    expect(await history.append(event)).toEqual({ status: 'saved', path: PATH })
    expect(disk(PATH)).toBe(
      '{"id":"e10000000000","type":"review","card":"c5d6e7f8g9h0","rating":3,"at":"2026-12-28T10:33:05.123-03:00"}\n',
    )
    expect(await history.read(PATH)).toEqual({ path: PATH, events: [event], problems: [] })
  })

  it('writes and reads every type of event', async () => {
    const base = { at: '2026-12-28T10:00:00Z' }
    const story = 'k3f9a1b2c3d4'
    const part = 'p7x2m4k8q1za'
    const events: HistoryEvent[] = [
      review('e1'),
      { ...base, id: 'e20000000000', type: 'undo', target: 'e10000000000' },
      { ...base, id: 'e30000000000', type: 'part_read', story, part },
      { ...base, id: 'e40000000000', type: 'part_unread', story, part },
      { ...base, id: 'e50000000000', type: 'story_started', story },
      { ...base, id: 'e60000000000', type: 'story_finished', story },
      { ...base, id: 'e70000000000', type: 'story_reopened', story },
      { ...base, id: 'e80000000000', type: 'story_reread', story },
    ]
    for (const event of events) expect((await history.append(event)).status).toBe('saved')
    expect(await history.read(PATH)).toEqual({ path: PATH, events, problems: [] })
  })

  it('RN-49: undoing keeps every earlier byte and leaves other devices alone', async () => {
    write(OTHER_PATH, `${lineOf(review('e0'))}\n`)
    await history.append(review('e1'))
    const before = disk(PATH)
    await history.append({ id: 'e20000000000', type: 'undo', target: 'e10000000000', at: '2026-12-28T10:33:09-03:00' })

    expect(disk(PATH).startsWith(before)).toBe(true)
    expect(disk(OTHER_PATH)).toBe(`${lineOf(review('e0'))}\n`)
    const files = await history.readAll()
    expect(mergeHistory(files.map(({ events }) => events))).toEqual([review('e0')])
  })

  it('uses the month written in the event, whatever the month in UTC', async () => {
    await history.append(review('e1', '2026-12-31T23:30:00-03:00'))
    await history.append(review('e2', '2027-01-01T00:10:00-03:00'))
    expect(disk(PATH)).toContain('e10000000000')
    expect(disk(`history/2027-01/${DEVICE}.jsonl`)).toContain('e20000000000')
  })

  it('does not join a new line to one that was cut', async () => {
    const cut = lineOf(review('e2')).slice(0, 30)
    write(PATH, `${lineOf(review('e1'))}\n${cut}`)
    expect(await history.read(PATH)).toEqual({ path: PATH, events: [review('e1')], problems: [] })

    await history.append(review('e3'))
    expect(disk(PATH)).toBe(`${lineOf(review('e1'))}\n${cut}\n${lineOf(review('e3'))}\n`)
    expect(await history.read(PATH)).toEqual({
      path: PATH,
      events: [review('e1'), review('e3')],
      problems: [{ path: PATH, reason: 'invalid-json', detail: null, line: 2 }],
    })
  })

  it('a complete last line without a line break counts before and after the next append', async () => {
    write(PATH, lineOf(review('e1')))
    expect((await history.read(PATH)).events).toEqual([review('e1')])
    await history.append(review('e2'))
    expect((await history.read(PATH)).events).toEqual([review('e1'), review('e2')])
  })

  it('keeps simultaneous events whole and in order', async () => {
    const events = Array.from({ length: 30 }, (_, index) => review(`e${index}x`))
    await Promise.all(events.map((event) => history.append(event)))
    expect(await history.read(PATH)).toEqual({ path: PATH, events, problems: [] })
  })

  it.each([
    ['git-conflict', Buffer.from(`<<<<<<< HEAD\n${lineOf(review('e1'))}\n=======\n>>>>>>> main\n`)],
    ['invalid-encoding', Buffer.from([0x7b, 0xff, 0x0a])],
  ])('RN-52: does not touch a file with %s', async (reason, bytes) => {
    write(PATH, bytes)
    expect(await history.append(review('e2'))).toEqual({
      status: 'problem',
      problem: { path: PATH, reason, detail: null },
    })
    expect(readFileSync(join(root, PATH)).equals(bytes)).toBe(true)
  })

  it('RN-54: does not write if the vault became newer or lost its mairu.json', async () => {
    write('mairu.json', disk('mairu.json').replace('"format": 1', '"format": 2'))
    expect(await history.append(review('e1'))).toMatchObject({ problem: { reason: 'newer-format' } })
    rmSync(join(root, 'mairu.json'))
    expect(await history.append(review('e1'))).toMatchObject({ problem: { reason: 'missing' } })
    expect(readdirSync(root)).not.toContain('history')
  })

  it.each([
    ['id', { id: 'short' }],
    ['card', { card: '../c5d6e7f8g9' }],
    ['rating', { rating: 5 }],
    ['at', { at: '2026-12-28T10:33:05' }],
    ['at', { at: '2026-02-30T10:33:05Z' }],
    ['type', { type: 'unknown' }],
  ])('refuses an event with an invalid %s', async (detail, change) => {
    const event = { ...review('e1'), ...change } as HistoryEvent
    expect(await history.append(event)).toEqual({
      status: 'rejected',
      problem: { path: '', reason: 'invalid-field', detail },
    })
    expect(readdirSync(root)).not.toContain('history')
  })

  it('refuses a device id that is not safe as a file name', () => {
    expect(() => new HistoryFiles(root, '../outside')).toThrow('Invalid device id')
  })
})

describe('read', () => {
  it('a vault without history is empty', async () => {
    expect(await history.readAll()).toEqual([])
  })

  it('RN-52: reports an invalid line and a conflicted file, and reads the rest', async () => {
    const invalid = lineOf({ ...review('e2'), rating: 5 } as unknown as HistoryEvent)
    write(PATH, `${lineOf(review('e1'))}\n${invalid}\n\n${lineOf(review('e3'))}\n`)
    write(OTHER_PATH, '<<<<<<< HEAD\n')
    expect(await history.readAll()).toEqual([
      {
        path: PATH,
        events: [review('e1'), review('e3')],
        problems: [{ path: PATH, reason: 'invalid-field', detail: 'rating', line: 2 }],
      },
      { path: OTHER_PATH, events: [], problems: [{ path: OTHER_PATH, reason: 'git-conflict', detail: null }] },
    ])
  })

  it('RN-86: ignores an event of an unknown type and keeps its line', async () => {
    const lines = [
      lineOf(review('e1')),
      '{"id":"e20000000000","type":"quiz_finished","score":8,"at":"2026-12-28T10:34:00-03:00"}',
      '{"type":"future"}',
    ]
    write(PATH, `${lines.join('\n')}\n`)
    expect(await history.read(PATH)).toEqual({ path: PATH, events: [review('e1')], problems: [] })

    await history.append(review('e3'))
    expect(disk(PATH)).toBe(`${[...lines, lineOf(review('e3'))].join('\n')}\n`)
    expect(await history.read(PATH)).toEqual({ path: PATH, events: [review('e1'), review('e3')], problems: [] })
  })

  it.each([['missing', undefined], ['empty', ''], ['a number', 1]])(
    'RN-52: an event whose type is %s is a problem',
    async (_name, type) => {
      write(PATH, `${JSON.stringify({ ...review('e1'), type })}\n`)
      expect(await history.read(PATH)).toEqual({
        path: PATH,
        events: [],
        problems: [{ path: PATH, reason: 'invalid-field', detail: 'type', line: 1 }],
      })
    },
  )

  it('accepts CRLF and BOM, and ignores files that are not history', async () => {
    write(PATH, `\uFEFF${lineOf(review('e1'))}\r\n${lineOf(review('e2'))}\r\n`)
    write('history/readme.md', 'x')
    write('history/2026-12/notes.txt', 'x')
    write('history/old/x.jsonl', 'x')
    expect(await history.readAll()).toEqual([{ path: PATH, events: [review('e1'), review('e2')], problems: [] }])
  })

  it('refuses a path outside the history', async () => {
    await expect(history.read('history/2026-12/../../mairu.jsonl')).rejects.toThrow('Not a history path')
  })
})
