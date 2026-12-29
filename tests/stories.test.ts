import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AudioChange } from '../src/application/audio/item-audio'
import { createDeck } from '../src/application/decks/create-deck'
import { createStory } from '../src/application/stories/create-story'
import { deleteStory } from '../src/application/stories/delete-story'
import { editStory } from '../src/application/stories/edit-story'
import { listStories } from '../src/application/stories/list-stories'
import { showStory, type StoryDetails } from '../src/application/stories/show-story'
import type { PartInput, StoryInput } from '../src/application/stories/story-content'
import type { StoryHistoryEvent } from '../src/domain/history/history-event'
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

const part = (text: string, audio: AudioChange = KEEP, id: string | null = null): PartInput => ({ id, text, audio })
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
  parts: parts.map(({ id, text }) => ({ id, text, audio: KEEP })),
})
const change = (id: string, input: (story: StoryInput) => Partial<StoryInput>, revision = storyOf(id).revision) => {
  const current = unchanged(storyOf(id))
  return vaults.run((deps) => editStory(deps, { id, revision, ...current, ...input(current) }))
}
const remove = (id: string, notes = 0) => {
  const { revision } = storyOf(id)
  return vaults.run((deps) => deleteStory(deps, { id, revision, notes }))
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
    const { revision } = storyOf(id)
    const text = readFileSync(pathOf(id), 'utf8').replace('One.', 'Outside.')
    writeFileSync(pathOf(id), text)
    expect(await change(id, () => ({ title: 'Mine' }), revision)).toEqual({ status: 'changed-outside' })
    await vaults.refresh()
    expect(await change(id, () => ({ title: 'Mine' }), revision)).toEqual({ status: 'changed-outside' })
    expect(readFileSync(pathOf(id), 'utf8')).toBe(text)
  })

  it('gives an id to a part written by hand, without a marker', async () => {
    const path = join(root, 'stories/tale-k3f9a1b2c3d4')
    mkdirSync(path, { recursive: true })
    const text = '---\nid: k3f9a1b2c3d4\ntitle: Tale\ncreated: 2026-12-28T10:00:00-03:00\n---\n\nBy hand.\n'
    writeFileSync(join(path, 'story.md'), text)
    await vaults.refresh()
    expect(storyOf('k3f9a1b2c3d4').parts).toEqual([{ id: null, audio: null, text: 'By hand.' }])
    await change('k3f9a1b2c3d4', () => ({ title: 'The Tale' }))
    expect(storyOf('k3f9a1b2c3d4').parts).toEqual([
      { id: expect.stringMatching(/^[a-z0-9]{12}$/), audio: null, text: 'By hand.' },
    ])
  })
})

describe('delete', () => {
  it('RN-06: deletes the story with its notes and unused audios, and keeps the decks', async () => {
    const id = await addStory({ audio: useAudio('all.mp3'), parts: [part('One.', useAudio('one.mp3'))] })
    const kept = await addStory({ title: 'Kept', audio: useAudio('one.mp3') })
    await vaults.run((deps) => createDeck({ ...deps, ...creation }, { name: 'Verbs', description: '' }))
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
})
