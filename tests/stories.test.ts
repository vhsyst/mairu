import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AudioChange } from '../src/application/audio/item-audio'
import { createDeck } from '../src/application/decks/create-deck'
import { changeStoryStatus, type StoryStatusChange } from '../src/application/stories/change-story-status'
import { createStory } from '../src/application/stories/create-story'
import { deleteStory } from '../src/application/stories/delete-story'
import { editStory } from '../src/application/stories/edit-story'
import { listStories } from '../src/application/stories/list-stories'
import { markPart } from '../src/application/stories/mark-part'
import { showStory, type StoryDetails } from '../src/application/stories/show-story'
import { showTodayStories } from '../src/application/stories/show-today-stories'
import type { PartInput, StoryInput } from '../src/application/stories/story-content'
import type { StoryHistoryEvent } from '../src/domain/history/history-event'
import { runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { createId } from '../src/infrastructure/vault/create-id'
import { OpenVault } from '../src/main/open-vault'

const KEEP: AudioChange = { type: 'keep' }

let folder: string
let root: string
let trash: string
let vaults: OpenVault
let index: VaultIndex
let clock: number

const creation = { now: () => new Date(Date.UTC(2026, 11, 28, 12, 0, clock++)), newId: createId }

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-stories-'))
  root = join(folder, 'vault')
  trash = join(folder, 'trash')
  mkdirSync(root)
  mkdirSync(trash)
  clock = 0
  vaults = new OpenVault({
    dataFolder: join(folder, 'data'),
    computer: 'DESKTOP',
    version: '0.1.0',
    runBackup: runBackupTask,
    createIndex: (dataFolder, path) => (index = new VaultIndex(path, indexPathOf(dataFolder, path), syncIndex)),
    moveToTrash: async (path) => renameSync(path, join(trash, basename(path))),
    onChange: () => {},
  })
  await vaults.create(root, 'Inglês')
})
afterEach(async () => {
  await index.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

const part = (text: string, audio: AudioChange = KEEP, id: string | null = null, translation = ''): PartInput => ({
  id,
  text,
  audio,
  translation,
})
const tryStory = (input: Partial<StoryInput>) =>
  vaults.run((deps) =>
    createStory({ ...deps, ...creation }, { title: 'The Lighthouse', audio: KEEP, parts: [part('One.')], ...input }),
  )
const addStory = async (input: Partial<StoryInput> = {}) => {
  const result = await tryStory(input)
  if (result.status !== 'saved') throw new Error(result.status)
  return result.id
}
const storyOf = (id: string) => showStory(index, id) as StoryDetails
/** O que o editor enviaria sem nenhuma mudança. */
const unchanged = ({ title, parts }: StoryDetails): StoryInput => ({
  title,
  audio: KEEP,
  parts: parts.map(({ id, text, translation }) => ({ id, text, audio: KEEP, translation: translation ?? '' })),
})
const change = (
  id: string,
  input: (story: StoryInput) => Partial<StoryInput>,
  { revision, translationRevision }: Pick<StoryDetails, 'revision' | 'translationRevision'> = storyOf(id),
) => {
  const current = unchanged(storyOf(id))
  const story = { ...current, ...input(current) }
  const texts = story.parts.flatMap((part) => (part.id === null ? [] : [{ partId: part.id, text: part.text }]))
  return vaults.run((deps) => editStory({ ...deps, ...creation }, { id, revision, translationRevision, ...story, texts }))
}
const remove = (id: string, notes = 0) => {
  const { revision, translationRevision } = storyOf(id)
  return vaults.run((deps) => deleteStory(deps, { id, revision, translationRevision, notes }))
}
const pathOf = (id: string) => join(root, index.item(id)!.path)
const useAudio = (name: string): AudioChange => {
  const source = join(folder, name)
  writeFileSync(source, name)
  return { type: 'replace', source }
}
const audios = () => (existsSync(join(root, 'audio')) ? readdirSync(join(root, 'audio')) : [])
const record = (story: string, type: 'story_started' | 'story_finished') =>
  vaults.run(async ({ history, index }) => {
    const at = creation.now().toISOString()
    const event: StoryHistoryEvent = { id: createId(), type, story, at }
    const result = await history.append(event)
    if (result.status === 'saved') await index.addEvent(result.path, event)
  })
const addNote = (story: string, content?: string) => {
  const notes = join(dirname(pathOf(story)), 'notes')
  mkdirSync(notes, { recursive: true })
  const id = createId()
  const text = `---\nid: ${id}\ntype: sticky\ncreated: 2026-12-28T10:00:00-03:00\n---\n\nNota.\n`
  writeFileSync(join(notes, `${id}.md`), content ?? text)
}
/** Uma história sem marcadores, com o id `k3f9a1b2c3d4`. */
const writeByHand = async () => {
  const path = join(root, 'stories/tale-k3f9a1b2c3d4')
  mkdirSync(path, { recursive: true })
  const text = '---\nid: k3f9a1b2c3d4\ntitle: Tale\ncreated: 2026-12-28T10:00:00-03:00\n---\n\nBy hand.\n'
  writeFileSync(join(path, 'story.md'), text)
  await vaults.refresh()
}
const mark = (story: StoryDetails, position: number, read = true) =>
  vaults.run((deps) => markPart({ ...deps, ...creation }, { ...story, position, read }))
const changeStatus = (story: StoryDetails, change: StoryStatusChange) =>
  vaults.run((deps) => changeStoryStatus({ ...deps, ...creation }, { ...story, change }))
const eventTypes = (id: string) => index.storyEvents(id).map(({ type }) => type)
const historyFile = () => {
  const month = join(root, 'history', '2026-12')
  return join(month, readdirSync(month)[0]!)
}

async function expectIndexMatchesFiles() {
  const read = () => [index.items('story'), index.items('note'), index.items('deck'), index.problems()]
  const before = read()
  await index.rebuild()
  expect(read()).toEqual(before)
}

describe('create', () => {
  it('RF-06, RN-01, RN-11: creates a story in an empty vault, without any deck', async () => {
    const id = await addStory({ title: ' The Lighthouse ', parts: [part('One.\n\nStill **one**.'), part('Two.')] })
    expect(storyOf(id)).toMatchObject({
      title: 'The Lighthouse',
      status: 'new',
      audio: null,
      notes: 0,
      read: [false, false],
      parts: [{ text: 'One.\n\nStill **one**.' }, { text: 'Two.' }],
    })
    expect(new Set(storyOf(id).parts.map((part) => part.id)).size).toBe(2)
    expect(existsSync(join(root, 'decks'))).toBe(false)
    await expectIndexMatchesFiles()
  })

  it('RN-01: refuses a story without a title or parts, an empty part and a marker in the text', async () => {
    const refusals: [Partial<StoryInput>, string][] = [
      [{ title: ' ' }, 'empty-title'],
      [{ parts: [] }, 'no-parts'],
      [{ parts: [part('One.'), part(' ')] }, 'empty-part'],
      [{ parts: [part('<!-- part: p7x2m4k8q1za -->')] }, 'marker-in-text'],
    ]
    for (const [input, reason] of refusals) expect(await tryStory(input)).toEqual({ status: 'refused', reason })
    expect(existsSync(join(root, 'stories'))).toBe(false)
  })

  it('RN-34, RN-35, RF-10: copies the audio of the story and of each part, and a part can be only audio', async () => {
    const id = await addStory({ audio: useAudio('all.mp3'), parts: [part('', useAudio('one.mp3')), part('Two.')] })
    const { audio, parts } = storyOf(id)
    expect(audio).toMatch(/^audio\/all-[0-9a-f]{8}\.mp3$/)
    expect(parts.map((part) => part.audio)).toEqual([expect.stringMatching(/^audio\/one-/), null])
    expect(audios()).toHaveLength(2)
  })

  it('leaves no audio behind when the story is not saved', async () => {
    const missing: AudioChange = { type: 'replace', source: join(folder, 'none.mp3') }
    expect(await tryStory({ audio: useAudio('all.mp3'), parts: [part('One.', missing)] })).toMatchObject({
      reason: 'audio-missing',
    })
    expect(await tryStory({ audio: useAudio('all.mp3'), parts: [part('<!-- part: x -->')] })).toMatchObject({
      reason: 'marker-in-text',
    })
    expect(audios()).toEqual([])
  })
})

describe('edit', () => {
  it('RF-07: adds, moves and deletes parts, and the others keep their ids', async () => {
    const id = await addStory({ parts: [part('One.'), part('Two.'), part('Three.')] })
    const path = pathOf(id)
    const [one, , three] = storyOf(id).parts
    const parts = [part('Three!', KEEP, three!.id), part('New.'), part('One.', KEEP, one!.id)]
    expect(await change(id, () => ({ title: 'Other', parts }))).toEqual({ status: 'saved', id })
    const edited = storyOf(id)
    expect(edited.parts.map(({ text }) => text)).toEqual(['Three!', 'New.', 'One.'])
    expect(edited.parts[0]!.id).toBe(three!.id)
    expect(edited.parts[2]!.id).toBe(one!.id)
    // O nome da pasta não muda com o título.
    expect(pathOf(id)).toBe(path)
    await expectIndexMatchesFiles()
  })

  it('RF-10: replaces, removes and moves audios with their parts, and trashes only the unused ones', async () => {
    const shared = useAudio('shared.mp3')
    const id = await addStory({ audio: useAudio('all.mp3'), parts: [part('One.', shared), part('Two.', shared)] })
    const sharedPath = storyOf(id).parts[0]!.audio
    await change(id, ({ parts }) => ({
      audio: useAudio('new.mp3'),
      parts: [{ ...parts[1]! }, { ...parts[0]!, audio: { type: 'remove' } }],
    }))
    expect(storyOf(id)).toMatchObject({ audio: expect.stringMatching(/new-/), parts: [{ audio: sharedPath }, { audio: null }] })
    expect(audios()).toHaveLength(2)
    expect(readdirSync(trash)).toEqual([expect.stringMatching(/^all-/)])
  })

  it('never overwrites a story changed outside the app', async () => {
    const id = await addStory()
    const seen = storyOf(id)
    const text = readFileSync(pathOf(id), 'utf8').replace('One.', 'Outside.')
    writeFileSync(pathOf(id), text)
    expect(await change(id, () => ({ title: 'Mine' }), seen)).toEqual({ status: 'changed-outside' })
    await vaults.refresh()
    expect(await change(id, () => ({ title: 'Mine' }), seen)).toEqual({ status: 'changed-outside' })
    expect(readFileSync(pathOf(id), 'utf8')).toBe(text)
  })

  it('gives an id to a part written by hand, without a marker', async () => {
    await writeByHand()
    expect(storyOf('k3f9a1b2c3d4').parts).toEqual([{ id: null, audio: null, text: 'By hand.', translation: null }])
    await change('k3f9a1b2c3d4', () => ({ title: 'The Tale' }))
    expect(storyOf('k3f9a1b2c3d4').parts).toEqual([
      { id: expect.stringMatching(/^[a-z0-9]{12}$/), audio: null, text: 'By hand.', translation: null },
    ])
  })
})

describe('delete', () => {
  it('RN-06: deletes the story with its notes and unused audios, and keeps the decks', async () => {
    const id = await addStory({ audio: useAudio('all.mp3'), parts: [part('One.', useAudio('one.mp3'))] })
    const kept = await addStory({ title: 'Kept', audio: useAudio('one.mp3') })
    await vaults.run((deps) => createDeck({ ...deps, ...creation }, { name: 'Verbs', description: '', stories: [] }))
    addNote(id)
    await vaults.refresh()
    expect(storyOf(id).notes).toBe(1)

    expect(await remove(id, 1)).toEqual({ status: 'deleted' })
    expect(listStories(index).map((story) => story.id)).toEqual([kept])
    expect(index.items('note')).toEqual([])
    expect(index.items('deck')).toHaveLength(1)
    expect(readdirSync(join(root, 'stories'))).toHaveLength(1)
    expect(audios()).toEqual([expect.stringMatching(/^one-/)])
    await expectIndexMatchesFiles()
  })

  it('RN-06: deletes nothing if a note appeared, or if one has a problem', async () => {
    const id = await addStory()
    addNote(id)
    expect(await remove(id)).toEqual({ status: 'changed-outside' })
    addNote(id, '<<<<<<< HEAD\na\n=======\nb\n>>>>>>> other\n')
    expect(await remove(id, 1)).toMatchObject({ status: 'problem', reason: 'git-conflict' })
    expect(readdirSync(trash)).toEqual([])
  })
})

describe('list', () => {
  it('RF-04: shows stories being read first, then the new ones, and the finished ones last', async () => {
    const titles = ['new 1', 'new 2', 'finished 1', 'finished 2', 'reading 1', 'reading 2']
    const ids = new Map<string, string>()
    for (const title of titles) ids.set(title, await addStory({ title }))
    for (const title of ['finished 1', 'finished 2']) await record(ids.get(title)!, 'story_finished')
    for (const title of ['reading 1', 'reading 2']) await record(ids.get(title)!, 'story_started')
    const expected = ['reading 2', 'reading 1', 'new 1', 'new 2', 'finished 2', 'finished 1']
    expect(listStories(index).map(({ title }) => title)).toEqual(expected)
  })

  it('RF-03, RF-04, RN-07: recommends one story and lists the others, without recording anything', async () => {
    const today = () => showTodayStories({ index, dayStart: '04:00', now: creation.now })
    expect(today()).toEqual({ recommended: null, others: [] })

    const [first, second] = [await addStory({ title: 'first' }), await addStory({ title: 'second' })]
    expect(today()).toMatchObject({ recommended: { id: first }, others: [{ id: second }] })
    expect(eventTypes(first)).toEqual([])
    await record(second, 'story_started')
    expect(today()).toMatchObject({ recommended: { id: second, status: 'reading' }, others: [{ id: first }] })
    await record(second, 'story_finished')
    expect(today()).toMatchObject({ recommended: { id: first }, others: [{ id: second, status: 'finished' }] })
  })
})

describe('read', () => {
  const twoParts = { parts: [part('One.'), part('Two.')] }
  const SAVED = { status: 'saved' }
  const CHANGED = { status: 'changed-outside' }

  it('RF-11, RN-03: marks and unmarks parts, and the first one starts the story', async () => {
    const id = await addStory(twoParts)
    expect(await mark(storyOf(id), 0)).toEqual(SAVED)
    expect(storyOf(id)).toMatchObject({ status: 'reading', read: [true, false], currentPart: 1 })
    expect(await mark(storyOf(id), 0, false)).toEqual(SAVED)
    expect(storyOf(id)).toMatchObject({ status: 'reading', read: [false, false], currentPart: 0 })
    await index.rebuild()
    expect(eventTypes(id)).toEqual(['part_read', 'part_unread'])
  })

  it('RN-02 to RN-05: starts, finishes, reopens and reads again, only from the right status', async () => {
    const id = await addStory(twoParts)
    const refused = async (...changes: StoryStatusChange[]) => {
      for (const change of changes) expect(await changeStatus(storyOf(id), change)).toEqual(CHANGED)
    }
    await refused('finish', 'reopen', 'reread')
    expect(await changeStatus(storyOf(id), 'start')).toEqual(SAVED)
    await refused('start', 'reopen', 'reread')
    await mark(storyOf(id), 0)
    expect(await changeStatus(storyOf(id), 'finish')).toEqual(SAVED)
    await refused('start', 'finish')
    expect(await changeStatus(storyOf(id), 'reopen')).toEqual(SAVED)
    expect(storyOf(id)).toMatchObject({ status: 'reading', read: [true, false] })
    await changeStatus(storyOf(id), 'finish')
    expect(await changeStatus(storyOf(id), 'reread')).toEqual(SAVED)
    expect(storyOf(id)).toMatchObject({ status: 'reading', read: [false, false], currentPart: 0 })
  })

  it('RN-05: marking a part does not reopen a finished story', async () => {
    const id = await addStory(twoParts)
    await record(id, 'story_finished')
    expect(await mark(storyOf(id), 1)).toEqual(SAVED)
    expect(storyOf(id)).toMatchObject({ status: 'finished', read: [false, true] })
  })

  it('records a double click once', async () => {
    const id = await addStory(twoParts)
    const story = storyOf(id)
    expect(await Promise.all([mark(story, 0), mark(story, 0)])).toEqual([SAVED, CHANGED])
    const reading = storyOf(id)
    const finishing = [changeStatus(reading, 'finish'), changeStatus(reading, 'finish')]
    expect(await Promise.all(finishing)).toEqual([SAVED, CHANGED])
    expect(eventTypes(id)).toEqual(['part_read', 'story_finished'])
  })

  it('refuses when the story or its history changed after the screen read it', async () => {
    const id = await addStory(twoParts)
    const story = storyOf(id)
    await record(id, 'story_started')
    expect(await mark(story, 0)).toEqual(CHANGED)
    const started = storyOf(id)
    writeFileSync(pathOf(id), readFileSync(pathOf(id), 'utf8').replace('One.', 'Outside.'))
    await vaults.refresh()
    expect(await mark(started, 0)).toEqual(CHANGED)
    expect(await changeStatus(started, 'finish')).toEqual(CHANGED)
    expect(eventTypes(id)).toEqual(['story_started'])
  })

  it('saves the id of a part written by hand before recording that it was read', async () => {
    await writeByHand()
    expect(await mark(storyOf('k3f9a1b2c3d4'), 0)).toEqual(SAVED)
    const { parts, read } = storyOf('k3f9a1b2c3d4')
    expect(parts[0]!.id).toMatch(/^[a-z0-9]{12}$/)
    expect(read).toEqual([true])
    expect(readFileSync(pathOf('k3f9a1b2c3d4'), 'utf8')).toContain(`<!-- part: ${parts[0]!.id} -->`)
    await expectIndexMatchesFiles()
    expect(storyOf('k3f9a1b2c3d4').read).toEqual([true])
  })

  it('records nothing when the id of the part cannot be saved', async () => {
    await writeByHand()
    const text = readFileSync(pathOf('k3f9a1b2c3d4'), 'utf8').replace('By hand.', 'Outside.')
    writeFileSync(pathOf('k3f9a1b2c3d4'), text)
    expect(await mark(storyOf('k3f9a1b2c3d4'), 0)).toEqual(CHANGED)
    expect(eventTypes('k3f9a1b2c3d4')).toEqual([])
    expect(readFileSync(pathOf('k3f9a1b2c3d4'), 'utf8')).toBe(text)
  })

  it('RN-52: records nothing in a history file with a conflict', async () => {
    const id = await addStory(twoParts)
    await changeStatus(storyOf(id), 'start')
    const conflict = `${readFileSync(historyFile(), 'utf8')}<<<<<<< HEAD\n`
    writeFileSync(historyFile(), conflict)
    expect(await mark(storyOf(id), 0)).toMatchObject({ status: 'problem', reason: 'git-conflict' })
    expect(storyOf(id).read).toEqual([false, false])
    expect(readFileSync(historyFile(), 'utf8')).toBe(conflict)
  })
})

describe('translation', () => {
  const fileOf = (id: string) => join(dirname(pathOf(id)), 'translation.md')
  const translations = (id: string) => storyOf(id).parts.map(({ translation }) => translation)
  const translate = (id: string, ...texts: string[]) =>
    change(id, ({ parts }) => ({ parts: parts.map((part, index) => ({ ...part, translation: texts[index] ?? '' })) }))
  const twoParts = { parts: [part('One.'), part('Two.')] }

  it('RN-64: translates only some parts, in a file beside the story, which does not change', async () => {
    const id = await addStory(twoParts)
    const story = readFileSync(pathOf(id), 'utf8')
    expect(storyOf(id).translationRevision).toBeNull()
    expect(existsSync(fileOf(id))).toBe(false)

    expect(await translate(id, '', ' Dois.\n\nFim. ')).toEqual({ status: 'saved', id })
    expect(translations(id)).toEqual([null, 'Dois.\n\nFim.'])
    expect(readFileSync(pathOf(id), 'utf8')).toBe(story)
    expect(readFileSync(fileOf(id), 'utf8')).toBe(
      `---\nstory: ${id}\n---\n\n<!-- part: ${storyOf(id).parts[1]!.id} -->\n\nDois.\n\nFim.\n`,
    )
    await expectIndexMatchesFiles()
    expect(translations(id)).toEqual([null, 'Dois.\n\nFim.'])
  })

  it('RN-64: creates a story already translated', async () => {
    const id = await addStory({ parts: [part('One.', KEEP, null, 'Um.'), part('Two.')] })
    expect(translations(id)).toEqual(['Um.', null])
  })

  it('RN-64: gives an id to a part written by hand before translating it', async () => {
    await writeByHand()
    expect(await translate('k3f9a1b2c3d4', 'À mão.')).toMatchObject({ status: 'saved' })
    const [only] = storyOf('k3f9a1b2c3d4').parts
    expect(only).toMatchObject({ id: expect.stringMatching(/^[a-z0-9]{12}$/), translation: 'À mão.' })
    expect(readFileSync(pathOf('k3f9a1b2c3d4'), 'utf8')).toContain(`<!-- part: ${only!.id} -->`)
  })

  it('RN-64: erasing the last translation moves the file to the trash', async () => {
    const id = await addStory(twoParts)
    await translate(id, 'Um.')
    expect(await translate(id)).toEqual({ status: 'saved', id })
    expect(storyOf(id)).toMatchObject({ translationRevision: null, parts: [{ translation: null }, { translation: null }] })
    expect(existsSync(fileOf(id))).toBe(false)
    expect(readdirSync(trash)).toEqual(['translation.md'])
    await expectIndexMatchesFiles()
  })

  it('RN-67: moving the parts keeps each translation, and deleting a part deletes its own', async () => {
    const id = await addStory(twoParts)
    await translate(id, 'Um.', 'Dois.')
    await change(id, ({ parts }) => ({ parts: [...parts].reverse() }))
    expect(storyOf(id).parts).toMatchObject([
      { text: 'Two.', translation: 'Dois.' },
      { text: 'One.', translation: 'Um.' },
    ])
    await change(id, ({ parts }) => ({ parts: parts.slice(0, 1) }))
    expect(translations(id)).toEqual(['Dois.'])
    expect(readFileSync(fileOf(id), 'utf8')).not.toContain('Um.')
  })

  it('keeps the translation of a part that is gone, without showing it', async () => {
    const id = await addStory(twoParts)
    await translate(id, 'Um.', 'Dois.')
    const orphan = '\n<!-- part: gone00000000 -->\n\nÓrfã.\n'
    writeFileSync(fileOf(id), readFileSync(fileOf(id), 'utf8') + orphan)
    await vaults.refresh()
    expect(translations(id)).toEqual(['Um.', 'Dois.'])

    await translate(id, 'Um!', 'Dois.')
    expect(readFileSync(fileOf(id), 'utf8')).toContain(orphan)
    await translate(id)
    expect(readFileSync(fileOf(id), 'utf8')).toContain(orphan)
    expect(readFileSync(fileOf(id), 'utf8')).not.toContain('Dois.')
  })

  it('RN-52: saves nothing when the translation changed outside or has a problem', async () => {
    const id = await addStory(twoParts)
    await translate(id, 'Um.')
    const story = readFileSync(pathOf(id), 'utf8')
    const rename = () => change(id, () => ({ title: 'Other' }))

    const outside = readFileSync(fileOf(id), 'utf8').replace('Um.', 'Fora.')
    writeFileSync(fileOf(id), outside)
    expect(await rename()).toEqual({ status: 'changed-outside' })

    const conflict = `${outside}<<<<<<< HEAD\n`
    writeFileSync(fileOf(id), conflict)
    await vaults.refresh()
    const blocked = { status: 'problem', reason: 'git-conflict' }
    expect(await rename()).toMatchObject(blocked)
    expect(await remove(id)).toMatchObject(blocked)

    expect(readFileSync(pathOf(id), 'utf8')).toBe(story)
    expect(readFileSync(fileOf(id), 'utf8')).toBe(conflict)
  })

  it('saves nothing when a translation has a part marker, or when its file appeared meanwhile', async () => {
    const id = await addStory(twoParts)
    const story = readFileSync(pathOf(id), 'utf8')
    const marker = `a\n<!-- part: ${'x'.repeat(12)} -->\nb`
    const refused = { status: 'refused', reason: 'marker-in-text' }
    expect(await translate(id, marker)).toEqual(refused)
    expect(await tryStory({ parts: [part('One.', KEEP, null, marker)] })).toEqual(refused)
    expect(listStories(index)).toHaveLength(1)

    const appeared = `---\nstory: ${id}\n---\n`
    writeFileSync(fileOf(id), appeared)
    expect(await translate(id, 'Um.')).toEqual({ status: 'changed-outside' })
    expect(readFileSync(pathOf(id), 'utf8')).toBe(story)
    expect(readFileSync(fileOf(id), 'utf8')).toBe(appeared)
  })

  it('deletes the translation with the story', async () => {
    const id = await addStory(twoParts)
    await translate(id, 'Um.')
    expect(await remove(id)).toEqual({ status: 'deleted' })
    expect(index.items('translation')).toEqual([])
    await expectIndexMatchesFiles()
  })
})
