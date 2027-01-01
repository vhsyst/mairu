import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createHighlight } from '../src/application/notes/create-highlight'
import { createSticky } from '../src/application/notes/create-sticky'
import { deleteNote } from '../src/application/notes/delete-note'
import { editNote } from '../src/application/notes/edit-note'
import { listHighlights } from '../src/application/notes/list-highlights'
import { listStickies } from '../src/application/notes/list-stickies'
import { createStory } from '../src/application/stories/create-story'
import { editStory } from '../src/application/stories/edit-story'
import { showStory, type StoryDetails } from '../src/application/stories/show-story'
import { runBackupTask } from '../src/infrastructure/backups/copy-vault'
import { indexPathOf } from '../src/infrastructure/index/index-path'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { createId } from '../src/infrastructure/vault/create-id'
import { OpenVault } from '../src/main/open-vault'

const TEXT = 'The old man climbed the stairs.'
const SECOND = 'He opened the door.'
const SAVED = { status: 'saved', id: expect.any(String) as string }
const CHANGED = { status: 'changed-outside' }

let folder: string
let root: string
let trash: string
let trashFails: boolean
let vaults: OpenVault
let index: VaultIndex
let story: string

const creation = { now: () => new Date(Date.UTC(2026, 11, 28, 12)), newId: createId }

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-notes-'))
  root = join(folder, 'vault')
  trash = join(folder, 'trash')
  trashFails = false
  mkdirSync(root)
  mkdirSync(trash)
  vaults = new OpenVault({
    dataFolder: join(folder, 'data'),
    computer: 'DESKTOP',
    version: '0.1.0',
    runBackup: runBackupTask,
    createIndex: (dataFolder, path) => (index = new VaultIndex(path, indexPathOf(dataFolder, path), syncIndex)),
    moveToTrash: async (path) => {
      if (trashFails) throw new Error('No trash')
      renameSync(path, join(trash, basename(path)))
    },
    onChange: () => {},
  })
  await vaults.create(root, 'Inglês')
  const parts = [TEXT, SECOND].map((text) => ({ id: null, text, audio: { type: 'keep' } as const, translation: '' }))
  const created = await vaults.run((deps) =>
    createStory({ ...deps, ...creation }, { title: 'Tale', audio: { type: 'keep' }, parts }),
  )
  if (created.status !== 'saved') throw new Error(created.status)
  story = created.id
})
afterEach(async () => {
  await index.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

const storyOf = (id = story) => showStory(index, id) as StoryDetails
const highlight = (quote: string, { note = '', position = 0, id = story, revision = storyOf(id).revision } = {}) => {
  const text = storyOf(id).parts[position]!.text
  const start = text.indexOf(quote)
  const range = { start, end: start + quote.length }
  return vaults.run((deps) =>
    createHighlight({ ...deps, ...creation }, { storyId: id, revision, position, text, range, note }),
  )
}
const list = (id = story) => {
  const texts = storyOf(id).parts.flatMap((part) => (part.id ? [{ partId: part.id, text: part.text }] : []))
  return listHighlights(index, { storyId: id, texts })
}
const edit = (id: string, revision: string, text: string) => vaults.run((deps) => editNote(deps, { id, revision, text }))
const remove = (id: string, revision: string) => vaults.run((deps) => deleteNote(deps, { id, revision }))
const pathOf = (id: string) => join(root, index.item(id)!.path)
const noteFiles = (id = story) => {
  const notes = join(dirname(pathOf(id)), 'notes')
  return existsSync(notes) ? readdirSync(notes) : []
}

describe('highlights', () => {
  it('RF-16, RF-17, RN-30: highlights with and without a note, and finds them again after a rebuild', async () => {
    expect(await highlight('the stairs')).toEqual(SAVED)
    expect(await highlight('old man', { note: '**old** here' })).toEqual(SAVED)
    expect(await highlight('opened', { position: 1 })).toEqual(SAVED)
    const expected = [
      { quote: 'old man', note: '**old** here', range: { start: 4, end: 11 } },
      { quote: 'the stairs', note: '', range: { start: 20, end: 30 } },
      { quote: 'opened', note: '', range: { start: 3, end: 9 } },
    ]
    expect(list()).toMatchObject(expected)
    expect(readFileSync(pathOf(list()[0]!.id), 'utf8')).toContain('color: yellow')
    await index.rebuild()
    expect(list()).toMatchObject(expected)
    expect(storyOf().notes).toBe(3)
  })

  it('RN-31: refuses an overlap, also from a double click, and accepts neighbors and other parts', async () => {
    const twice = [highlight('old man'), highlight('old man')]
    expect(await Promise.all(twice)).toEqual([SAVED, { status: 'refused', reason: 'overlap' }])
    expect(await highlight('man climbed')).toEqual({ status: 'refused', reason: 'overlap' })
    expect(await highlight(' climbed ')).toEqual(SAVED)
    expect(await highlight('the door', { position: 1 })).toEqual(SAVED)
    expect(noteFiles()).toHaveLength(3)
  })

  it('refuses an empty selection and a story that changed outside', async () => {
    expect(await highlight(' ')).toEqual({ status: 'refused', reason: 'empty-selection' })
    const { revision } = storyOf()
    writeFileSync(pathOf(story), readFileSync(pathOf(story), 'utf8').replace('stairs', 'hill'))
    await vaults.refresh()
    expect(await highlight('old man', { revision })).toEqual(CHANGED)
    expect(noteFiles()).toEqual([])
  })

  it('saves the id of a part written by hand before the highlight', async () => {
    const id = 'k3f9a1b2c3d4'
    const path = join(root, `stories/tale-${id}`)
    mkdirSync(path, { recursive: true })
    const text = `---\nid: ${id}\ntitle: Tale\ncreated: 2026-12-28T10:00:00-03:00\n---\n\nWritten by hand.\n`
    writeFileSync(join(path, 'story.md'), text)
    await vaults.refresh()
    expect(storyOf(id).parts[0]!.id).toBeNull()
    expect(await highlight('by hand', { id })).toEqual(SAVED)
    const partId = storyOf(id).parts[0]!.id
    expect(partId).toMatch(/^[a-z0-9]{12}$/)
    expect(list(id)).toMatchObject([{ partId, quote: 'by hand', range: { start: 8, end: 15 } }])
  })

  it('RN-32: lists a lost quote last, without changing its file', async () => {
    await highlight('old man', { note: 'Keep me.' })
    await highlight('the stairs')
    const [lost] = list()
    const before = readFileSync(pathOf(lost!.id), 'utf8')
    writeFileSync(pathOf(story), readFileSync(pathOf(story), 'utf8').replace('The old man', 'She'))
    await vaults.refresh()
    expect(list()).toMatchObject([{ quote: 'the stairs' }, { quote: 'old man', note: 'Keep me.', range: null }])
    expect(readFileSync(pathOf(lost!.id), 'utf8')).toBe(before)
  })
})

describe('editing the story', () => {
  /** Salva a história só com estas partes. O texto é simples, igual ao renderizado. */
  const save = (parts: { id: string; text: string }[], texts = parts.map(({ id, text }) => ({ partId: id, text }))) => {
    const { revision, translationRevision, title } = storyOf()
    const input = parts.map((part) => ({ ...part, audio: { type: 'keep' } as const, translation: '' }))
    return vaults.run((deps) =>
      editStory(
        { ...deps, ...creation },
        { id: story, revision, translationRevision, title, audio: { type: 'keep' }, parts: input, texts },
      ),
    )
  }
  const partsNow = () => storyOf().parts.map(({ id, text }) => ({ id: id!, text }))
  const contents = () =>
    Object.fromEntries(index.notesOf(index.item(story)!.path).map(({ path }) => [path, readFileSync(join(root, path), 'utf8')]))
  const stickies = () => listStickies(index, story).map(({ text }) => text)
  const editOutside = (from: string, to: string) =>
    writeFileSync(pathOf(story), readFileSync(pathOf(story), 'utf8').replace(from, to))

  it('RN-32: updates found quotes, turns lost notes into sticky notes and leaves lost highlights', async () => {
    await highlight('the stairs', { note: 'Stays.' })
    await highlight('old man', { note: 'Mine.' })
    await highlight('climbed')
    const lost = list().find(({ quote }) => quote === 'climbed')!
    const before = readFileSync(pathOf(lost.id), 'utf8')
    const [first, second] = partsNow()
    expect(await save([{ ...first!, text: 'At night, she ran up the stairs.' }, second!])).toMatchObject(SAVED)
    expect(list()).toMatchObject([
      { quote: 'the stairs', note: 'Stays.', range: { start: 21, end: 31 } },
      { quote: 'climbed', range: null },
    ])
    expect(readFileSync(pathOf(list()[0]!.id), 'utf8')).toContain('position: 21')
    expect(readFileSync(pathOf(lost.id), 'utf8')).toBe(before)
    expect(stickies()).toEqual(['> old man\n\nMine.'])
    const file = Object.values(contents()).find((text) => text.includes('type: sticky'))
    expect(file).not.toMatch(/^(part|quote|before|after|position|color):/m)
    await index.rebuild()
    expect(stickies()).toEqual(['> old man\n\nMine.'])
    expect(index.problems()).toEqual([])
  })

  it('RN-32: keeps the notes of a deleted part, and counts them for the confirmation', async () => {
    await highlight('opened', { position: 1, note: 'Mine.' })
    await highlight('the door', { position: 1 })
    expect(storyOf().partHighlights).toEqual([
      { withNote: 0, withoutNote: 0 },
      { withNote: 1, withoutNote: 1 },
    ])
    await save([partsNow()[0]!])
    expect(stickies()).toEqual(['> opened\n\nMine.'])
    expect(list()).toMatchObject([{ quote: 'the door', range: null }])
    expect(noteFiles()).toHaveLength(2)
  })

  it('RN-32: converts on the next save after an edit outside, or if the app closed in between', async () => {
    await highlight('old man', { note: 'Mine.' })
    const before = contents()
    editOutside('The old man', 'She')
    await vaults.refresh()
    list()
    expect(contents()).toEqual(before)
    // Salvar sem mudar o texto já basta.
    await save(partsNow())
    expect(stickies()).toEqual(['> old man\n\nMine.'])
  })

  it('writes no note when nothing moved', async () => {
    await highlight('old man', { note: 'Mine.' })
    await highlight('the stairs')
    const before = contents()
    const [first, second] = partsNow()
    await save([second!, first!])
    expect(contents()).toEqual(before)
  })

  it('never overwrites a note changed outside, and still handles the others', async () => {
    await highlight('old man', { note: 'Mine.' })
    await highlight('the stairs', { note: 'Other.' })
    const { id } = list()[0]!
    const conflict = `<<<<<<< HEAD\n${readFileSync(pathOf(id), 'utf8')}`
    writeFileSync(pathOf(id), conflict)
    expect(await save([partsNow()[1]!])).toMatchObject(SAVED)
    expect(readFileSync(pathOf(id), 'utf8')).toBe(conflict)
    expect(stickies()).toEqual(['> the stairs\n\nOther.'])
  })

  it('changes no note when the story is not saved, or without the text of a part', async () => {
    await highlight('old man', { note: 'Mine.' })
    const before = contents()
    const parts = partsNow()
    await expect(save(parts, [])).rejects.toThrow('Missing rendered text')
    editOutside('stairs', 'hill')
    expect(await save([parts[1]!])).toEqual(CHANGED)
    expect(contents()).toEqual(before)
  })
})

describe('note of a highlight', () => {
  it('RN-30: adds, changes and clears the note, and the highlight stays', async () => {
    await highlight('old man')
    for (const note of ['First.', 'Second.', '']) {
      const [{ id, revision }] = list() as [ReturnType<typeof list>[number]]
      expect(await edit(id, revision, note)).toEqual({ status: 'saved', id })
      expect(list()).toMatchObject([{ id, note, range: { start: 4, end: 11 } }])
    }
  })

  it('never overwrites or deletes a note changed outside the app', async () => {
    await highlight('old man', { note: 'Mine.' })
    const [{ id, revision }] = list() as [ReturnType<typeof list>[number]]
    writeFileSync(pathOf(id), readFileSync(pathOf(id), 'utf8').replace('Mine.', 'Outside.'))
    // Também antes de o app perceber a mudança.
    expect(await edit(id, revision, 'New.')).toEqual(CHANGED)
    expect(await remove(id, revision)).toEqual(CHANGED)
    await vaults.refresh()
    expect(await edit(id, revision, 'New.')).toEqual(CHANGED)
    expect(await remove(id, revision)).toEqual(CHANGED)
    expect(list()).toMatchObject([{ note: 'Outside.' }])
  })

  it('moves the file to the trash, and deletes nothing if the trash fails', async () => {
    await highlight('old man', { note: 'Mine.' })
    const [{ id, revision }] = list() as [ReturnType<typeof list>[number]]
    trashFails = true
    await expect(remove(id, revision)).rejects.toThrow('No trash')
    expect(list()).toHaveLength(1)
    trashFails = false
    expect(await remove(id, revision)).toEqual({ status: 'deleted' })
    expect(list()).toEqual([])
    expect(noteFiles()).toEqual([])
    expect(readdirSync(trash)).toHaveLength(1)
  })
})

describe('sticky notes', () => {
  const EMPTY = { status: 'refused', reason: 'empty-note' }
  const stick = (text: string, storyId = story) =>
    vaults.run((deps) => createSticky({ ...deps, ...creation }, { storyId, text }))
  const stickies = () => listStickies(index, story)

  it('RF-19: creates, edits and deletes, apart from the highlights', async () => {
    await highlight('old man', { note: 'Mine.' })
    expect(await stick('**General** note')).toEqual(SAVED)
    const [{ id, revision }] = stickies() as [ReturnType<typeof stickies>[number]]
    expect(readFileSync(pathOf(id), 'utf8')).toContain('type: sticky')
    expect(await edit(id, revision, 'Changed.')).toEqual({ status: 'saved', id })
    await index.rebuild()
    expect(stickies()).toMatchObject([{ id, text: 'Changed.' }])
    expect(list()).toHaveLength(1)
    expect(await remove(id, stickies()[0]!.revision)).toEqual({ status: 'deleted' })
    expect(stickies()).toEqual([])
    expect(list()).toHaveLength(1)
    expect(readdirSync(trash)).toHaveLength(1)
  })

  it('RF-19: goes from the oldest to the newest, also across time zones', async () => {
    const notes = join(dirname(pathOf(story)), 'notes')
    mkdirSync(notes, { recursive: true })
    // Pelo texto da data, a ordem seria a inversa.
    const dates = { aaaaaaaaaaaa: '2026-12-28T09:00:00-03:00', bbbbbbbbbbbb: '2026-12-28T10:00:00+02:00' }
    for (const [id, created] of Object.entries(dates))
      writeFileSync(join(notes, `${id}.md`), `---\nid: ${id}\ntype: sticky\ncreated: ${created}\n---\n\nNote\n`)
    await vaults.refresh()
    expect(stickies().map(({ id }) => id)).toEqual(['bbbbbbbbbbbb', 'aaaaaaaaaaaa'])
  })

  it('refuses an empty text and a story that is gone', async () => {
    expect(await stick(' \n ')).toEqual(EMPTY)
    expect(await stick('Note', 'zzzzzzzzzzzz')).toEqual(CHANGED)
    expect(noteFiles()).toEqual([])
    await stick('Note')
    const [{ id, revision }] = stickies() as [ReturnType<typeof stickies>[number]]
    expect(await edit(id, revision, ' ')).toEqual(EMPTY)
    expect(stickies()).toMatchObject([{ text: 'Note' }])
  })

  it('never overwrites or deletes a sticky note changed outside the app', async () => {
    await stick('Mine.')
    const [{ id, revision }] = stickies() as [ReturnType<typeof stickies>[number]]
    writeFileSync(pathOf(id), readFileSync(pathOf(id), 'utf8').replace('Mine.', 'Outside.'))
    expect(await edit(id, revision, 'New.')).toEqual(CHANGED)
    expect(await remove(id, revision)).toEqual(CHANGED)
    await vaults.refresh()
    expect(stickies()).toMatchObject([{ text: 'Outside.' }])
  })
})
