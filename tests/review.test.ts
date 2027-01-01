import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createCard } from '../src/application/decks/create-card'
import { createDeck } from '../src/application/decks/create-deck'
import { deleteCard } from '../src/application/decks/delete-card'
import { editCard } from '../src/application/decks/edit-card'
import { answerCard } from '../src/application/review/answer-card'
import { type ReviewDeck, showReview } from '../src/application/review/show-review'
import { undoAnswer } from '../src/application/review/undo-answer'
import type { Rating } from '../src/domain/history/history-event'
import { runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { createId } from '../src/infrastructure/vault/create-id'
import { OpenVault } from '../src/main/open-vault'

let folder: string
let root: string
let vaults: OpenVault
let index: VaultIndex
let clock: Date

/** Cada leitura do relógio avança um segundo. */
const now = () => (clock = new Date(clock.getTime() + 1000))
const creation = { now, newId: createId }

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-review-'))
  root = join(folder, 'vault')
  mkdirSync(root)
  // No fuso da máquina, longe da virada do dia de estudo.
  clock = new Date(2026, 11, 28, 12)
  vaults = new OpenVault({
    dataFolder: join(folder, 'data'),
    computer: 'DESKTOP',
    version: '0.1.0',
    runBackup: runBackupTask,
    createIndex: (dataFolder, path) => (index = new VaultIndex(path, indexPathOf(dataFolder, path), syncIndex)),
    moveToTrash: async (path) => rmSync(path),
    onChange: () => {},
  })
  await vaults.create(root, 'Inglês')
})
afterEach(async () => {
  await index.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

async function addCards(...fronts: string[]): Promise<string[]> {
  const deck = await vaults.run((deps) => createDeck({ ...deps, ...creation }, { name: 'Verbs', description: '', stories: [] }))
  if (deck.status !== 'saved') throw new Error(deck.status)
  const ids: string[] = []
  for (const front of fronts) {
    const card = { deckId: deck.id, front, back: `${front} (verso)`, audio: { type: 'keep' as const } }
    const result = await vaults.run((deps) => createCard({ ...deps, ...creation }, card))
    if (result.status !== 'saved') throw new Error(result.status)
    ids.push(result.id)
  }
  return ids
}

const show = (deck: ReviewDeck) => showReview({ index, limits: vaults.parts!.reviewLimits, now }, deck)

const answer = (cardId: string, lastReviewAt: string | null, rating: Rating) =>
  vaults.run((deps) => answerCard({ ...deps, ...creation }, { cardId, lastReviewAt, rating }))

/** Responde o card que está na vez. */
async function answerNext(deck: ReviewDeck, rating: Rating): Promise<string> {
  const { card } = show(deck)
  if (!card) throw new Error('The deck is empty')
  const result = await answer(card.id, card.lastReviewAt, rating)
  if (result.status !== 'saved') throw new Error(result.status)
  return result.answerId
}

const undo = (answerId: string) => vaults.run((deps) => undoAnswer({ ...deps, ...creation }, { answerId }))

function historyFiles(): string[] {
  const history = join(root, 'history')
  if (!existsSync(history)) return []
  return readdirSync(history, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.jsonl'))
    .map((path) => join(history, path))
}
const historyLines = () =>
  historyFiles().flatMap((path) =>
    readFileSync(path, 'utf8')
      .trimEnd()
      .split('\n')
      .map((line) => JSON.parse(line)),
  )

describe('reviewing', () => {
  it('RF-27: shows the cards one by one, the oldest first, until none is left', async () => {
    const [climb, fall] = await addCards('climb', 'fall')
    expect(show('today')).toEqual({
      remaining: { today: 2, again: 0 },
      card: { id: climb, revision: expect.any(String), lastReviewAt: null, front: 'climb', back: 'climb (verso)', audio: null, clip: null, clipIgnored: false },
    })
    await answerNext('today', 3)
    expect(show('today')).toMatchObject({ remaining: { today: 1 }, card: { id: fall } })
    await answerNext('today', 4)
    expect(show('today')).toEqual({ remaining: { today: 0, again: 0 }, card: null })
  })

  it('RN-14, RN-60: edits the card on the screen without losing its reviews or its turn', async () => {
    const [climb] = await addCards('climb', 'fall')
    await answerNext('today', 1)
    const before = show('again')
    const { id, revision, back } = before.card!
    expect(id).toBe(climb)
    const lines = historyLines()
    const edited = { id, revision, front: 'to climb', back, audio: { type: 'keep' as const } }
    expect(await vaults.run((deps) => editCard(deps, edited))).toMatchObject({ status: 'saved' })

    expect(historyLines()).toEqual(lines)
    expect(show('again')).toEqual({
      ...before,
      card: { ...before.card, front: 'to climb', revision: expect.not.stringMatching(revision) },
    })
    // A versão antiga não grava por cima.
    expect(await vaults.run((deps) => editCard(deps, edited))).toEqual({ status: 'changed-outside' })
  })

  it.each([1, 2, 3, 4] as const)('RN-23: rating %i adds one line to the history', async (rating) => {
    const [card] = await addCards('climb')
    const id = await answerNext('today', rating)
    expect(historyLines()).toEqual([{ id, type: 'review', card, rating, at: expect.any(String) }])
  })

  it('RN-24, RN-25, RF-29: a skipped card moves to "Rever hoje" and stays until it is remembered', async () => {
    const [climb, fall] = await addCards('climb', 'fall')
    await answerNext('today', 1)
    await answerNext('today', 1)
    expect(show('today')).toEqual({ remaining: { today: 0, again: 2 }, card: null })
    expect(show('again').card?.id).toBe(climb)

    await answerNext('again', 1)
    expect(show('again')).toMatchObject({ remaining: { again: 2 }, card: { id: fall } })
    await answerNext('again', 2)
    await answerNext('again', 3)
    expect(show('again')).toEqual({ remaining: { today: 0, again: 0 }, card: null })
    expect(historyLines()).toHaveLength(5)
  })

  it('RN-20: follows a new limit written in the mairu.json', async () => {
    await addCards('climb', 'fall')
    const path = join(root, 'mairu.json')
    const settings = JSON.parse(readFileSync(path, 'utf8'))
    writeFileSync(path, JSON.stringify({ ...settings, review: { ...settings.review, newPerDay: 1 } }))
    const { contentVersion } = vaults.state
    await vaults.refresh()
    expect(show('today').remaining.today).toBe(1)
    expect(vaults.state.contentVersion).toBeGreaterThan(contentVersion)
  })
})

describe('undoing', () => {
  it('RF-31, RN-49: brings the card back without erasing the answer', async () => {
    await addCards('climb', 'fall')
    const before = show('today')
    const id = await answerNext('today', 1)
    expect(await undo(id)).toEqual({ status: 'undone' })
    expect(show('today')).toEqual(before)
    expect(historyLines()).toMatchObject([{ id, type: 'review' }, { type: 'undo', target: id }])
  })

  it('RF-31: puts a card back at the start of "Rever hoje"', async () => {
    await addCards('climb', 'fall')
    await answerNext('today', 1)
    await answerNext('today', 1)
    const before = show('again')
    for (const rating of [1, 4] as const) {
      await undo(await answerNext('again', rating))
      expect(show('again')).toEqual(before)
    }
  })

  it('RN-48: the index stays equal to the files', async () => {
    await addCards('climb', 'fall')
    await undo(await answerNext('today', 4))
    await answerNext('today', 1)
    const cards = index.cards()
    await index.rebuild()
    expect(index.cards()).toEqual(cards)
  })
})

describe('refusing', () => {
  it('does not count the same answer twice', async () => {
    const [card] = await addCards('climb')
    const results = await Promise.all([answer(card!, null, 1), answer(card!, null, 1)])
    expect(results).toEqual([{ status: 'saved', answerId: expect.any(String) }, { status: 'changed-outside' }])
    expect(historyLines()).toHaveLength(1)
  })

  it('RN-51: refuses a card that was answered on another device meanwhile', async () => {
    const [card] = await addCards('climb')
    const month = join(root, 'history', '2026-12')
    mkdirSync(month, { recursive: true })
    const event = { id: 'eeeeeeeeeeee', type: 'review', card, rating: 3, at: '2026-12-28T10:00:00-03:00' }
    writeFileSync(join(month, 'nnnnnnnnnnnn.jsonl'), `${JSON.stringify(event)}\n`)
    await vaults.refresh()
    expect(await answer(card!, null, 1)).toEqual({ status: 'changed-outside' })
    expect(historyLines()).toEqual([event])
  })

  it('refuses a card that no longer exists', async () => {
    const [id] = await addCards('climb')
    const { revision } = index.item(id!)!
    await vaults.run((deps) => deleteCard(deps, { id: id!, revision }))
    expect(await answer(id!, null, 3)).toEqual({ status: 'changed-outside' })
    expect(historyFiles()).toEqual([])
  })

  it('RN-54: records nothing if the vault now has a newer format', async () => {
    const [id] = await addCards('climb')
    const path = join(root, 'mairu.json')
    writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, 'utf8')), format: 99 }))
    const problem = { status: 'problem', path: 'mairu.json', reason: 'newer-format' }
    expect(await answer(id!, null, 3)).toEqual(problem)
    expect(await undo('aaaaaaaaaaaa')).toEqual(problem)
    expect(historyFiles()).toEqual([])
  })

  it('RN-52: does not touch a vault with a git conflict, and keeps the card pending', async () => {
    const [id] = await addCards('climb')
    const conflict = '<<<<<<< HEAD\na\n=======\nb\n>>>>>>> other\n'
    writeFileSync(join(root, 'mairu.json'), conflict)
    expect(await answer(id!, null, 3)).toMatchObject({ status: 'problem', reason: 'git-conflict' })
    expect(readFileSync(join(root, 'mairu.json'), 'utf8')).toBe(conflict)
    expect(historyFiles()).toEqual([])
    expect(show('today').card?.id).toBe(id)
  })
})
