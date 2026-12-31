import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openLink } from '../src/application/links/open-link'
import { createSession } from '../src/application/listening/create-session'
import { deleteSession } from '../src/application/listening/delete-session'
import { editSession } from '../src/application/listening/edit-session'
import { listSessions } from '../src/application/listening/list-sessions'
import type { SessionInput } from '../src/application/listening/session-input'
import { showSummary } from '../src/application/listening/show-summary'
import type { HistoryEvent } from '../src/domain/history/history-event'
import { runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { createId } from '../src/infrastructure/vault/create-id'
import { OpenVault } from '../src/main/open-vault'

const INPUT: SessionInput = {
  date: '2026-12-28',
  title: 'Podcast sobre faróis',
  link: 'https://exemplo.com/episodio',
  minutes: 35,
  comprehension: 3,
  notes: '"by the time" apareceu várias vezes.',
}

let folder: string
let root: string
let trash: string
let trashFails: boolean
let vaults: OpenVault
let index: VaultIndex
let clock: Date

const now = () => clock

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-listening-'))
  root = join(folder, 'vault')
  trash = join(folder, 'trash')
  mkdirSync(root)
  mkdirSync(trash)
  trashFails = false
  // Uma segunda-feira, no fuso da máquina.
  clock = new Date(2026, 11, 28, 12)
  vaults = new OpenVault({
    dataFolder: join(folder, 'data'),
    computer: 'DESKTOP',
    version: '0.1.0',
    runBackup: runBackupTask,
    createIndex: (dataFolder, path) => (index = new VaultIndex(path, indexPathOf(dataFolder, path), syncIndex)),
    moveToTrash: async (path) => {
      if (trashFails) throw new Error('no trash')
      renameSync(path, join(trash, basename(path)))
    },
    onChange: () => {},
  })
  await vaults.create(root, 'Inglês')
})
afterEach(async () => {
  await index.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

const tryAdd = (change: Partial<SessionInput> = {}) =>
  vaults.run((deps) => createSession({ ...deps, now, newId: createId }, { ...INPUT, ...change }))
async function add(change: Partial<SessionInput> = {}): Promise<string> {
  const result = await tryAdd(change)
  if (result.status !== 'saved') throw new Error(result.status)
  return result.id
}
const sessionOf = (id: string) => listSessions(index).find((session) => session.id === id)!
const edit = (id: string, revision: string, change: Partial<SessionInput>) =>
  vaults.run((deps) => editSession({ ...deps, now }, { ...INPUT, ...change, id, revision }))
const remove = (id: string, revision = sessionOf(id).revision) =>
  vaults.run((deps) => deleteSession(deps, { id, revision }))
const pathOf = (id: string) => join(root, index.item(id)!.path)
const summary = () => showSummary({ index, reviewLimits: vaults.parts!.reviewLimits, now })

/** Grava o histórico como se viesse de outro computador e atualiza o índice. */
async function writeHistory(month: string, device: string, ...events: HistoryEvent[]): Promise<void> {
  mkdirSync(join(root, 'history', month), { recursive: true })
  const lines = events.map((event) => `${JSON.stringify(event)}\n`)
  writeFileSync(join(root, 'history', month, `${device}.jsonl`), lines.join(''))
  await index.sync()
}
const eventId = (letter: string) => letter.repeat(12)
const review = (id: string, card: string, at: string): HistoryEvent => ({
  id: eventId(id),
  type: 'review',
  card: eventId(card),
  rating: 3,
  at,
})
const undo = (id: string, target: string, at: string): HistoryEvent => ({
  id: eventId(id),
  type: 'undo',
  target: eventId(target),
  at,
})

describe('sessions', () => {
  it('RF-43, RN-37: stores the session in a file of its own', async () => {
    const id = await add({ title: '  Podcast sobre faróis ' })
    expect(pathOf(id)).toBe(join(root, 'listening', '2026', `2026-12-28-${id}.md`))
    expect(listSessions(index)).toEqual([{ ...INPUT, id, revision: expect.any(String) }])
  })

  it('RN-37: a blank title or link is stored as absent', async () => {
    const id = await add({ title: ' ' })
    expect(sessionOf(id)).toMatchObject({ title: null, link: INPUT.link })
    expect(sessionOf(await add({ link: '' }))).toMatchObject({ title: INPUT.title, link: null })
  })

  it.each([
    [{ title: '', link: ' ' }, 'empty-session'],
    [{ link: 'exemplo.com' }, 'invalid-link'],
    [{ minutes: 0 }, 'invalid-minutes'],
    [{ comprehension: 0 }, 'invalid-comprehension'],
    [{ date: '2026-12-29' }, 'future-date'],
  ])('refuses %o and writes nothing', async (change, reason) => {
    expect(await tryAdd(change)).toEqual({ status: 'refused', reason })
    expect(existsSync(join(root, 'listening'))).toBe(false)
  })

  it('RN-38: before 4 am, today is still the previous day', async () => {
    clock = new Date(2026, 11, 28, 3, 59)
    expect(summary().today).toBe('2026-12-27')
    expect(await tryAdd()).toEqual({ status: 'refused', reason: 'future-date' })
  })

  it('RF-44: lists the most recent first', async () => {
    await add({ title: 'b', date: '2026-12-20' })
    await add({ title: 'a', date: '2026-12-28' })
    await add({ title: 'c', date: '2025-12-31' })
    expect(listSessions(index).map(({ title }) => title)).toEqual(['a', 'b', 'c'])
  })

  it('RF-44: edits the session and keeps the file name when the date changes', async () => {
    const id = await add()
    const path = pathOf(id)
    const { revision } = sessionOf(id)
    expect(await edit(id, revision, { date: '2025-05-01', minutes: 50 })).toEqual({ status: 'saved', id })
    expect(sessionOf(id)).toMatchObject({ date: '2025-05-01', minutes: 50 })
    expect(pathOf(id)).toBe(path)
    // A mesma revisão não serve mais.
    expect(await edit(id, revision, {})).toEqual({ status: 'changed-outside' })
    const before = index.items('listening')
    await index.rebuild()
    expect(index.items('listening')).toEqual(before)
  })

  it('does not save or delete over a change made outside', async () => {
    const id = await add()
    const { revision } = sessionOf(id)
    writeFileSync(pathOf(id), readFileSync(pathOf(id), 'utf8').replace('minutes: 35', 'minutes: 40'))
    expect(await edit(id, revision, { minutes: 1 })).toEqual({ status: 'changed-outside' })
    expect(await remove(id, revision)).toEqual({ status: 'changed-outside' })
    expect(readFileSync(pathOf(id), 'utf8')).toContain('minutes: 40')
    expect(readdirSync(trash)).toEqual([])
  })

  it('RF-44: deletes only the session, to the trash', async () => {
    const [id, kept] = [await add(), await add()]
    const path = pathOf(id)
    expect(await remove(id)).toEqual({ status: 'deleted' })
    expect(existsSync(path)).toBe(false)
    expect(readdirSync(trash)).toEqual([basename(path)])
    expect(listSessions(index).map((session) => session.id)).toEqual([kept])
  })

  it('deletes nothing if the trash fails', async () => {
    const id = await add()
    trashFails = true
    await expect(remove(id)).rejects.toThrow('no trash')
    expect(existsSync(pathOf(id))).toBe(true)
    expect(listSessions(index)).toHaveLength(1)
  })

  it('RN-39: does not change the history nor the schedules', async () => {
    await writeHistory('2026-12', eventId('d'), review('e', 'c', '2026-12-28T10:00:00-03:00'))
    const schedule = index.scheduleOf(eventId('c'))
    const history = readdirSync(join(root, 'history'), { recursive: true })
    await remove(await add())
    await add()
    expect(schedule).not.toBeNull()
    expect(index.scheduleOf(eventId('c'))).toEqual(schedule)
    expect(readdirSync(join(root, 'history'), { recursive: true })).toEqual(history)
  })
})

describe('RF-45: summary', () => {
  it('RN-40, RN-43: adds the minutes of the week and of the month', async () => {
    await add()
    await add()
    await add({ date: '2026-12-27', minutes: 10 })
    await add({ date: '2026-11-30', minutes: 100 })
    expect(summary()).toEqual({
      today: '2026-12-28',
      week: { start: '2026-12-28', end: '2027-01-03', minutes: 70, cards: 0 },
      month: { start: '2026-12-01', end: '2026-12-31', minutes: 80, cards: 0 },
    })
  })

  it('RN-42: counts the reviewed cards, even the deleted ones, once a day', async () => {
    // Nenhum destes cards existe no vault.
    await writeHistory(
      '2026-12',
      eventId('d'),
      review('e', 'a', '2026-12-28T10:00:00-03:00'),
      review('f', 'a', '2026-12-28T11:00:00-03:00'),
      review('g', 'b', '2026-12-28T11:00:00-03:00'),
      review('h', 'a', '2026-12-10T11:00:00-03:00'),
    )
    expect(summary()).toMatchObject({ week: { cards: 2 }, month: { cards: 3 } })
  })

  it('RN-43: a week between two months counts the reviews of both', async () => {
    clock = new Date(2027, 0, 2, 12)
    await writeHistory('2026-12', eventId('d'), review('e', 'a', '2026-12-30T10:00:00-03:00'))
    // Ainda é o dia 31, porque o dia vira às 4h.
    await writeHistory('2027-01', eventId('d'), review('f', 'a', '2027-01-01T02:00:00-03:00'))
    expect(summary()).toMatchObject({ week: { cards: 2 }, month: { cards: 0 } })
  })

  it('RN-49, RN-51: ignores repeated ids and reviews undone in another month', async () => {
    clock = new Date(2026, 11, 28, 12)
    const kept = review('f', 'b', '2026-12-28T10:00:00-03:00')
    await writeHistory('2026-12', eventId('d'), review('e', 'a', '2026-12-28T10:00:00-03:00'), kept)
    await writeHistory('2026-12', eventId('x'), kept)
    expect(summary().month.cards).toBe(2)
    // Fora dos meses lidos pela consulta.
    await writeHistory('2027-03', eventId('d'), undo('u', 'e', '2027-03-01T10:00:00-03:00'))
    expect(summary().month.cards).toBe(1)
  })
})

describe('RN-44: links', () => {
  it('opens only web links', async () => {
    const opened: string[] = []
    const deps = { openInBrowser: async (url: string) => void opened.push(url) }
    await openLink(deps, 'https://exemplo.com/a')
    await expect(openLink(deps, 'file:///C:/Windows/notepad.exe')).rejects.toThrow()
    expect(opened).toEqual(['https://exemplo.com/a'])
  })
})
