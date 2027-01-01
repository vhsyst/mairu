import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { CardAudioChange } from '../src/application/decks/card-audio'
import { createCard } from '../src/application/decks/create-card'
import { createDeck } from '../src/application/decks/create-deck'
import { deleteCard } from '../src/application/decks/delete-card'
import { deleteDeck } from '../src/application/decks/delete-deck'
import { editCard } from '../src/application/decks/edit-card'
import { editDeck } from '../src/application/decks/edit-deck'
import { showClipSources } from '../src/application/decks/list-clip-sources'
import { listDecks } from '../src/application/decks/list-decks'
import { moveCard } from '../src/application/decks/move-card'
import { type DeckDetails, showDeck } from '../src/application/decks/show-deck'
import { createStory } from '../src/application/stories/create-story'
import { deleteStory } from '../src/application/stories/delete-story'
import { showStory } from '../src/application/stories/show-story'
import { runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { createId } from '../src/infrastructure/vault/create-id'
import { OpenVault } from '../src/main/open-vault'

const CONFLICT = '<<<<<<< HEAD\na\n=======\nb\n>>>>>>> other\n'

let folder: string
let root: string
let trash: string
let trashFails: boolean
let vaults: OpenVault
let index: VaultIndex
let clock: number

const creation = { now: () => new Date(Date.UTC(2026, 11, 28, 12, 0, clock++)), newId: createId }

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-decks-'))
  root = join(folder, 'vault')
  trash = join(folder, 'trash')
  mkdirSync(root)
  mkdirSync(trash)
  trashFails = false
  clock = 0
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

const addDeck = async (name = 'Verbs', stories: string[] = []) => {
  const result = await vaults.run((deps) => createDeck({ ...deps, ...creation }, { name, description: '', stories }))
  if (result.status !== 'saved') throw new Error(result.status)
  return result.id
}
const tryCard = (deckId: string, front: string, audioSource: string | null = null, back = 'verso') =>
  vaults.run((deps) =>
    createCard({ ...deps, ...creation }, {
      deckId,
      front,
      back,
      audio: audioSource === null ? { type: 'keep' } : { type: 'replace', source: audioSource },
    }),
  )
const addCard = async (...args: Parameters<typeof tryCard>) => {
  const result = await tryCard(...args)
  if (result.status !== 'saved') throw new Error(result.status)
  return result.id
}
const deckOf = (id: string) => showDeck(index, id) as DeckDetails
const cardOf = (deckId: string, id: string) => deckOf(deckId).cards.find((card) => card.id === id)!
const pathOf = (id: string) => join(root, index.item(id)!.path)
const change = (deckId: string, id: string, text: { front?: string; back?: string }, audio: CardAudioChange = { type: 'keep' }) => {
  const card = cardOf(deckId, id)
  return vaults.run((deps) =>
    editCard(deps, { id, revision: card.revision, front: card.front, back: card.back, ...text, audio }),
  )
}
const removeCard = (deckId: string, id: string) => {
  const { revision } = cardOf(deckId, id)
  return vaults.run((deps) => deleteCard(deps, { id, revision }))
}
const move = (from: string, id: string, deckId: string) => {
  const { revision } = cardOf(from, id)
  return vaults.run((deps) => moveCard(deps, { id, revision, deckId }))
}
const removeDeck = (id: string, cards: number) => vaults.run((deps) => deleteDeck(deps, { id, cards }))
const makeAudio = (name: string, content = name) => {
  const path = join(folder, name)
  writeFileSync(path, content)
  return path
}
const audios = () => (existsSync(join(root, 'audio')) ? readdirSync(join(root, 'audio')) : [])

/** O índice atualizado aos poucos precisa ser igual ao refeito a partir dos arquivos (RN-48). */
async function expectIndexMatchesFiles() {
  const before = [index.items('deck'), index.items('card'), index.problems()]
  await index.rebuild()
  expect([index.items('deck'), index.items('card'), index.problems()]).toEqual(before)
}

describe('decks', () => {
  it('RF-22: creates, lists by name, edits and keeps the folder when the name changes', async () => {
    const verbs = await addDeck('  Verbs ')
    await addDeck('Água')
    await addCard(verbs, 'climb')
    expect(listDecks(index)).toMatchObject([
      { name: 'Água', cards: 0 },
      { name: 'Verbs', cards: 1 },
    ])

    const path = pathOf(verbs)
    const { revision } = deckOf(verbs)
    const edit = { id: verbs, revision, name: 'Verbos', description: '**Todos**', stories: [] }
    expect(await vaults.run((deps) => editDeck(deps, edit))).toEqual({ status: 'saved', id: verbs })
    expect(deckOf(verbs)).toMatchObject({ name: 'Verbos', description: '**Todos**', cards: [{ front: 'climb' }] })
    expect(pathOf(verbs)).toBe(path)
    // A mesma revisão não serve mais.
    expect(await vaults.run((deps) => editDeck(deps, edit))).toEqual({ status: 'changed-outside' })
    await expectIndexMatchesFiles()
  })

  it('RF-23, RN-11: links a deck to stories, ignores the ones that are gone and keeps their ids', async () => {
    const storyInput = { audio: { type: 'keep' as const }, parts: [{ id: null, text: 'One.', audio: { type: 'keep' as const }, translation: '' }] }
    const addStory = async (title: string) => {
      const result = await vaults.run((deps) => createStory({ ...deps, ...creation }, { title, ...storyInput }))
      if (result.status !== 'saved') throw new Error(result.status)
      return result.id
    }
    const [keeper, train] = [await addStory('The Keeper'), await addStory('Night Train')]
    const verbs = await addDeck('Verbs', [keeper, keeper, 'zzzzzzzzzzzz'])
    // Um id novo só entra se a história existir.
    expect(deckOf(verbs)).toMatchObject({ storyIds: [keeper], stories: [{ id: keeper, title: 'The Keeper' }] })
    await addCard(verbs, 'climb')
    expect(showStory(index, keeper)?.decks).toEqual([{ id: verbs, name: 'Verbs', cards: 1 }])
    expect(showStory(index, train)?.decks).toEqual([])

    // A ligação com uma história que ainda não chegou pelo git.
    const path = pathOf(verbs)
    writeFileSync(path, readFileSync(path, 'utf8').replace(/^stories:.*$/m, `stories: [${keeper}, zzzzzzzzzzzz]`))
    await vaults.refresh()
    expect(deckOf(verbs)).toMatchObject({ storyIds: [keeper, 'zzzzzzzzzzzz'], stories: [{ id: keeper }] })
    expect(listDecks(index)).toMatchObject([{ name: 'Verbs', stories: [{ id: keeper, title: 'The Keeper' }] }])

    const { revision, name, description, storyIds } = deckOf(verbs)
    const stories = [...storyIds.filter((id) => id !== keeper), train]
    await vaults.run((deps) => editDeck(deps, { id: verbs, revision, name, description, stories }))
    expect(deckOf(verbs)).toMatchObject({ storyIds: ['zzzzzzzzzzzz', train], stories: [{ id: train }] })
    await expectIndexMatchesFiles()
  })

  it('refuses an empty name', async () => {
    const result = await vaults.run((deps) => createDeck({ ...deps, ...creation }, { name: ' ', description: '', stories: [] }))
    expect(result).toEqual({ status: 'refused', reason: 'empty-name' })
    expect(existsSync(join(root, 'decks'))).toBe(false)
  })

  it('RN-15: deletes the deck with its cards, and only them', async () => {
    const [verbs, nouns] = [await addDeck('Verbs'), await addDeck('Nouns')]
    await addCard(verbs, 'climb')
    await addCard(verbs, 'fall')
    const kept = await addCard(nouns, 'stairs')
    expect(await removeDeck(verbs, 2)).toEqual({ status: 'deleted' })
    expect(listDecks(index).map(({ name }) => name)).toEqual(['Nouns'])
    expect(index.items('card').map(({ value }) => value.id)).toEqual([kept])
    expect(readdirSync(join(root, 'decks'))).toHaveLength(1)
    expect(readdirSync(trash)).toHaveLength(1)
    await expectIndexMatchesFiles()
  })

  it('RN-15: deletes nothing if the number of cards is not the confirmed one', async () => {
    const deck = await addDeck()
    const card = await addCard(deck, 'climb')
    // Um `git pull` trouxe outro card enquanto a confirmação estava aberta.
    const text = readFileSync(pathOf(card), 'utf8').replace(card, 'zzzzzzzzzzzz')
    writeFileSync(join(pathOf(card), '../zzzzzzzzzzzz.md'), text)
    expect(await removeDeck(deck, 1)).toEqual({ status: 'changed-outside' })
    expect(deckOf(deck).cards).toHaveLength(2)
    expect(readdirSync(trash)).toEqual([])
    expect(await removeDeck(deck, 2)).toEqual({ status: 'deleted' })
  })

  it('RN-52: does not delete a deck that has a file with a problem', async () => {
    const deck = await addDeck()
    const card = await addCard(deck, 'climb')
    const path = index.item(card)!.path
    writeFileSync(join(root, path), CONFLICT)
    expect(await removeDeck(deck, 0)).toEqual({ status: 'problem', path, reason: 'git-conflict' })
    expect(readFileSync(join(root, path), 'utf8')).toBe(CONFLICT)
  })

  it('keeps everything when the trash fails', async () => {
    const deck = await addDeck()
    const card = await addCard(deck, 'climb')
    trashFails = true
    await expect(removeDeck(deck, 1)).rejects.toThrow('no trash')
    await expect(removeCard(deck, card)).rejects.toThrow('no trash')
    expect(deckOf(deck).cards).toHaveLength(1)
    await expectIndexMatchesFiles()
  })
})

describe('cards', () => {
  it('RN-10, RF-24, RF-25: creates cards inside one deck and shows them in order of creation', async () => {
    const [verbs, nouns] = [await addDeck('Verbs'), await addDeck('Nouns')]
    for (const front of ['one', 'two', 'three']) await addCard(verbs, front, null, `${front} back`)
    expect(deckOf(verbs).cards).toMatchObject([
      { front: 'one', back: 'one back' },
      { front: 'two', back: 'two back' },
      { front: 'three', back: 'three back' },
    ])
    expect(deckOf(nouns).cards).toEqual([])
    await expectIndexMatchesFiles()
  })

  it('RN-14: editing keeps the review history and the schedule', async () => {
    const deck = await addDeck()
    const card = await addCard(deck, 'climb')
    const event = { id: createId(), type: 'review' as const, card, rating: 3 as const, at: '2026-12-28T10:00:00.000-03:00' }
    await vaults.run(async ({ history, index }) => {
      const result = await history.append(event)
      if (result.status === 'saved') await index.addEvent(result.path, event)
    })
    const schedule = index.scheduleOf(card)
    expect(schedule).not.toBeNull()

    expect(await change(deck, card, { front: 'to climb' })).toMatchObject({ status: 'saved' })
    expect(cardOf(deck, card).front).toBe('to climb')
    expect(index.scheduleOf(card)).toEqual(schedule)
    await index.rebuild()
    expect(index.scheduleOf(card)).toEqual(schedule)
  })

  it('RN-62: moving and undoing keep the id, the text, the audio, the history and the schedule', async () => {
    const [verbs, nouns] = [await addDeck('Verbs'), await addDeck('Nouns')]
    const card = await addCard(verbs, 'climb', makeAudio('climb.mp3'))
    await addCard(verbs, 'fall')
    const event = { id: createId(), type: 'review' as const, card, rating: 3 as const, at: '2026-12-28T10:00:00.000-03:00' }
    await vaults.run(async ({ history, index }) => {
      const result = await history.append(event)
      if (result.status === 'saved') await index.addEvent(result.path, event)
    })
    const [details, schedule, text] = [cardOf(verbs, card), index.scheduleOf(card), readFileSync(pathOf(card), 'utf8')]
    const [origin, reviews] = [pathOf(card), index.reviewsWithin({ start: '2026-12-28', end: '2026-12-28' })]
    expect(schedule).not.toBeNull()
    expect(reviews).toHaveLength(1)

    for (const [from, to] of [
      [verbs, nouns],
      [nouns, verbs],
    ] as const) {
      expect(await move(from, card, to)).toEqual({ status: 'moved' })
      expect(deckOf(from).cards.map(({ id }) => id)).not.toContain(card)
      expect(existsSync(origin)).toBe(to === verbs)
      for (const step of ['updated', 'rebuilt']) {
        if (step === 'rebuilt') await expectIndexMatchesFiles()
        expect(cardOf(to, card)).toEqual(details)
        expect(index.scheduleOf(card)).toEqual(schedule)
        expect(index.reviewsWithin({ start: '2026-12-28', end: '2026-12-28' })).toEqual(reviews)
      }
      expect(readFileSync(pathOf(card), 'utf8')).toBe(text)
    }
    expect(deckOf(verbs).cards.map(({ front }) => front)).toEqual(['climb', 'fall'])
    expect(audios()).toHaveLength(1)
    expect(readdirSync(trash)).toEqual([])
  })

  it('RN-62: moves nothing if the card or the deck changed, or if the place is taken', async () => {
    const [verbs, nouns] = [await addDeck('Verbs'), await addDeck('Nouns')]
    const card = await addCard(verbs, 'climb')
    const origin = pathOf(card)
    const text = readFileSync(origin, 'utf8')
    const target = join(dirname(pathOf(nouns)), 'cards', `${card}.md`)

    expect(await move(verbs, card, 'missing00000')).toEqual({ status: 'changed-outside' })
    expect(await move(verbs, card, card)).toEqual({ status: 'changed-outside' })
    expect(await move(verbs, card, verbs)).toEqual({ status: 'moved' })

    // Ainda não percebido pelo índice.
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, 'taken')
    expect(await move(verbs, card, nouns)).toEqual({ status: 'changed-outside' })
    expect(readFileSync(target, 'utf8')).toBe('taken')
    rmSync(target)

    const deckText = readFileSync(pathOf(nouns), 'utf8')
    writeFileSync(pathOf(nouns), CONFLICT)
    expect(await move(verbs, card, nouns)).toMatchObject({ status: 'problem', reason: 'git-conflict' })
    rmSync(pathOf(nouns))
    expect(await move(verbs, card, nouns)).toEqual({ status: 'changed-outside' })
    writeFileSync(pathOf(nouns), deckText)

    writeFileSync(origin, text.replace('climb', 'edited'))
    expect(await move(verbs, card, nouns)).toEqual({ status: 'changed-outside' })
    expect(readFileSync(origin, 'utf8')).toContain('edited')
    expect(existsSync(target)).toBe(false)
  })

  it('refuses a card with nothing to show, a front with the marker, and a deck that is gone', async () => {
    const deck = await addDeck()
    expect(await tryCard(deck, ' ')).toEqual({ status: 'refused', reason: 'empty-card' })
    expect(await tryCard(deck, 'a\n<!-- back -->\nb')).toEqual({ status: 'refused', reason: 'marker-in-text' })
    expect(await tryCard('aaaaaaaaaaaa', 'a')).toEqual({ status: 'changed-outside' })
    expect(deckOf(deck).cards).toEqual([])
  })

  it('never overwrites or deletes a card changed outside the app', async () => {
    const deck = await addDeck()
    const card = await addCard(deck, 'climb')
    const text = readFileSync(pathOf(card), 'utf8').replace('climb', 'fall')
    writeFileSync(pathOf(card), text)
    expect(await change(deck, card, { front: 'mine' })).toEqual({ status: 'changed-outside' })
    expect(await removeCard(deck, card)).toEqual({ status: 'changed-outside' })
    expect(readFileSync(pathOf(card), 'utf8')).toBe(text)
  })

  it('RF-51: tells the screen when a card changes outside the app', async () => {
    const deck = await addDeck()
    const card = await addCard(deck, 'climb')
    writeFileSync(pathOf(card), readFileSync(pathOf(card), 'utf8').replace('climb', 'fall'))
    const before = vaults.state.contentVersion
    await vaults.refresh()
    expect(vaults.state.contentVersion).toBeGreaterThan(before)
    expect(cardOf(deck, card).front).toBe('fall')
  })
})

describe('audio', () => {
  it('RN-34, RN-35: copies the chosen file, which can be deleted afterwards', async () => {
    const deck = await addDeck()
    const source = makeAudio('Climb Águia.MP3', 'sound')
    const card = await addCard(deck, '', source)
    rmSync(source)
    const { audio } = cardOf(deck, card)
    expect(audio).toMatch(/^audio\/climb-aguia-[0-9a-f]{8}\.mp3$/)
    expect(readFileSync(join(root, audio!), 'utf8')).toBe('sound')
    expect(audios()).toHaveLength(1)
  })

  it('stores the same audio once, even when chosen from the vault itself', async () => {
    const deck = await addDeck()
    const first = await addCard(deck, 'a', makeAudio('climb.mp3'))
    const inVault = join(root, cardOf(deck, first).audio!)
    await addCard(deck, 'b', inVault)
    expect(audios()).toHaveLength(1)
  })

  it('refuses a missing file and another type, and leaves no copy of a card that was not saved', async () => {
    const deck = await addDeck()
    expect(await tryCard(deck, 'a', join(folder, 'none.mp3'))).toEqual({ status: 'refused', reason: 'audio-missing' })
    expect(await tryCard(deck, 'a', makeAudio('a.txt'))).toEqual({ status: 'refused', reason: 'audio-unsupported' })
    expect(await tryCard(deck, '<!-- back -->', makeAudio('a.mp3'))).toMatchObject({ reason: 'marker-in-text' })
    expect(audios()).toEqual([])
  })

  it('RN-34: replaces and removes the audio, and trashes the old one', async () => {
    const deck = await addDeck()
    const card = await addCard(deck, 'climb', makeAudio('old.mp3'))
    await change(deck, card, {}, { type: 'replace', source: makeAudio('new.mp3') })
    expect(audios()).toEqual([basename(cardOf(deck, card).audio!)])
    expect(readdirSync(trash)).toEqual([expect.stringMatching(/^old-/)])

    expect(await change(deck, card, { front: '' }, { type: 'remove' })).toMatchObject({ reason: 'empty-card' })
    await change(deck, card, {}, { type: 'remove' })
    expect(cardOf(deck, card).audio).toBeNull()
    expect(audios()).toEqual([])
  })

  it('keeps an audio that another card or a story part still uses', async () => {
    const [deck, other] = [await addDeck('Verbs'), await addDeck('Other')]
    const source = makeAudio('climb.mp3')
    const [first, second] = [await addCard(deck, 'a', source), await addCard(other, 'b', source)]
    const { audio } = cardOf(deck, first)
    await removeCard(deck, first)
    expect(audios()).toHaveLength(1)

    // A história chegou por fora: só a leitura antes de excluir a enxerga.
    const story = join(root, 'stories/tale-k3f9a1b2c3d4')
    mkdirSync(story, { recursive: true })
    const frontmatter = '---\nid: k3f9a1b2c3d4\ntitle: Tale\ncreated: 2026-12-28T10:00:00-03:00\n---\n'
    writeFileSync(join(story, 'story.md'), `${frontmatter}\n<!-- part: p7x2m4k8q1za audio="${audio}" -->\n\nText.\n`)
    await removeCard(other, second)
    expect(audios()).toHaveLength(1)
  })

  it('keeps the audio while a file that may use it cannot be read, and trashes it with the deck otherwise', async () => {
    const [deck, other] = [await addDeck('Verbs'), await addDeck('Other')]
    const card = await addCard(deck, 'a', makeAudio('climb.mp3'))
    await addCard(deck, 'b', makeAudio('fall.mp3'))
    const broken = await addCard(other, 'c')
    const path = pathOf(broken)
    const good = readFileSync(path, 'utf8')
    writeFileSync(path, CONFLICT)
    await removeCard(deck, card)
    expect(audios()).toHaveLength(2)

    writeFileSync(path, good)
    expect(await removeDeck(deck, 1)).toEqual({ status: 'deleted' })
    expect(audios()).toEqual([expect.stringMatching(/^climb-/)])
  })
})

describe('clips', () => {
  const clip = { start: 12.4, end: 15.9 }
  const addStory = async (general: string | null, part: string) => {
    const replace = (source: string | null) =>
      source === null ? { type: 'keep' as const } : { type: 'replace' as const, source: makeAudio(source) }
    const input = {
      title: 'The Lighthouse',
      audio: replace(general),
      parts: [{ id: null, text: 'One.', audio: replace(part), translation: '' }],
    }
    const result = await vaults.run((deps) => createStory({ ...deps, ...creation }, input))
    if (result.status !== 'saved') throw new Error(result.status)
    return result.id
  }
  const createWith = async (deckId: string, audio: CardAudioChange) => {
    const input = { deckId, front: 'climbed', back: '', audio }
    return vaults.run((deps) => createCard({ ...deps, ...creation }, input))
  }

  it('RN-68: offers the audio of the linked stories and saves only the file and the two times', async () => {
    const story = await addStory('general.mp3', 'part.mp3')
    await addStory(null, 'other.mp3')
    const deck = await addDeck('Verbs', [story])
    const sources = showClipSources(index, { type: 'deck', id: deck })
    expect(sources).toEqual([
      { path: expect.stringMatching(/^audio\/general-/), storyTitle: 'The Lighthouse', part: null },
      { path: expect.stringMatching(/^audio\/part-/), storyTitle: 'The Lighthouse', part: 0 },
    ])

    const { path } = sources[1]!
    const before = audios()
    const result = await createWith(deck, { type: 'use', path, clip })
    if (result.status !== 'saved') throw new Error(result.status)
    expect(readFileSync(pathOf(result.id), 'utf8')).toContain(`\naudio: ${path}\nclip: 12.4-15.9 ${path}\n`)
    expect(cardOf(deck, result.id)).toMatchObject({ audio: path, clip, clipIgnored: false })
    expect(audios()).toEqual(before)
    expect(showClipSources(index, { type: 'card', id: result.id })).toEqual(sources)
    await expectIndexMatchesFiles()
  })

  it('RN-68: editing the text keeps the clip, and changing or removing the audio drops it', async () => {
    const deck = await addDeck('Verbs', [await addStory(null, 'part.mp3')])
    const { path } = showClipSources(index, { type: 'deck', id: deck })[0]!
    const card = await addCard(deck, 'climb', makeAudio('own.mp3'))
    const own = cardOf(deck, card).audio!
    // O áudio do próprio card também serve, sem ser de uma história.
    expect(await change(deck, card, {}, { type: 'use', path: own, clip })).toMatchObject({ status: 'saved' })
    await change(deck, card, { back: 'subir' })
    expect(cardOf(deck, card)).toMatchObject({ audio: own, clip, back: 'subir' })

    await change(deck, card, {}, { type: 'use', path: own, clip: null })
    expect(cardOf(deck, card)).toMatchObject({ audio: own, clip: null, clipIgnored: false })
    expect(readdirSync(trash)).toEqual([])

    await change(deck, card, {}, { type: 'use', path, clip })
    expect(readdirSync(trash)).toEqual([expect.stringMatching(/^own-/)])
    await change(deck, card, {}, { type: 'replace', source: makeAudio('new.mp3') })
    expect(cardOf(deck, card)).toMatchObject({ clip: null, clipIgnored: false })
    await change(deck, card, {}, { type: 'use', path, clip })
    await change(deck, card, {}, { type: 'remove' })
    expect(readFileSync(pathOf(card), 'utf8')).not.toContain('clip')
  })

  it('RN-69: deleting the story keeps the audio that a card still uses', async () => {
    const story = await addStory('general.mp3', 'part.mp3')
    const deck = await addDeck('Verbs', [story])
    const { path } = showClipSources(index, { type: 'deck', id: deck })[1]!
    const result = await createWith(deck, { type: 'use', path, clip })
    if (result.status !== 'saved') throw new Error(result.status)

    const { revision } = index.item(story)!
    const seen = { id: story, revision, translationRevision: null, notes: 0 }
    expect(await vaults.run((deps) => deleteStory(deps, seen))).toEqual({ status: 'deleted' })
    expect(audios()).toEqual([basename(path)])
    expect(cardOf(deck, result.id)).toMatchObject({ audio: path, clip })
  })

  it('RN-70: shows a clip that is not valid as ignored, without a problem and without touching it', async () => {
    const deck = await addDeck()
    const card = await addCard(deck, 'climb', makeAudio('own.mp3'))
    const good = readFileSync(pathOf(card), 'utf8')
    for (const line of ['clip: 1-2 audio/other.mp3', `clip: 3-2 ${cardOf(deck, card).audio}`, 'clip: soon', 'clip: [1, 2]']) {
      writeFileSync(pathOf(card), good.replace('created:', `${line}\ncreated:`))
      await vaults.refresh()
      expect(index.problems()).toEqual([])
      expect(cardOf(deck, card), line).toMatchObject({ clip: null, clipIgnored: true })
      await change(deck, card, { back: line })
      expect(readFileSync(pathOf(card), 'utf8')).toContain(`\n${line}\n`)
    }
  })

  it('RN-70: refuses an audio that is not offered and a clip that ends before it starts', async () => {
    await addStory(null, 'part.mp3')
    const deck = await addDeck()
    const card = await addCard(deck, 'climb', makeAudio('own.mp3'))
    const path = cardOf(deck, card).audio!
    const [unlinked] = audios().filter((name) => name.startsWith('part-'))
    const outside = { type: 'use' as const, path: `audio/${unlinked}`, clip }
    expect(await change(deck, card, {}, outside)).toMatchObject({ status: 'refused', reason: 'audio-missing' })
    expect(await createWith(deck, outside)).toMatchObject({ status: 'refused', reason: 'audio-missing' })
    const inverted = { type: 'use' as const, path, clip: { start: 3, end: 2 } }
    expect(await change(deck, card, {}, inverted)).toMatchObject({ status: 'refused', reason: 'invalid-clip' })
  })
})
