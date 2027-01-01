import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import * as fs from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { FSRS7_DEFAULT_WEIGHTS } from 'ts-fsrs/models/fsrs-7'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoredItem, VaultItem } from '../../application/ports'
import type { Card } from '../../domain/decks/card'
import type { Vault } from '../../domain/vaults/vault'
import { VaultFiles } from './vault-files'

vi.mock('node:fs/promises', async (importOriginal) => {
  const original = await importOriginal<typeof fs>()
  return { ...original, rename: vi.fn(original.rename) }
})

const VAULT: Vault = {
  id: 'v8k2m4x7q1zt',
  name: 'Inglês',
  review: { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null },
}
const CREATED = '2026-12-28T10:20:00-03:00'
const DECK_PATH = 'decks/farol-a81c9d8e7f6g/deck.md'
const CARD_PATH = 'decks/farol-a81c9d8e7f6g/cards/c5d6e7f8g9h0.md'
const DECK_TEXT = `---\nid: a81c9d8e7f6g\nname: Farol\ncreated: ${CREATED}\n---\n`
const CARD_TEXT = `---\nid: c5d6e7f8g9h0\ncreated: ${CREATED}\n---\n\nFront\n\n<!-- back -->\n\nBack\n`
const CONFLICT = CARD_TEXT.replace('Front', '<<<<<<< HEAD\nFront\n=======\nOther\n>>>>>>> main')
const NEW_CARD: Card = { id: 'newcard00000', audio: null, clip: null, created: CREATED, front: 'F', back: 'B' }

let root: string
let vault: VaultFiles

const write = (path: string, content: string | Buffer) => {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), content)
}
const disk = (path: string) => readFileSync(join(root, path), 'utf8')
const allFiles = () => readdirSync(root, { recursive: true, encoding: 'utf8' })
const temporaries = () => allFiles().filter((path) => path.endsWith('.tmp'))

async function open() {
  const contents = await vault.readAll()
  if (contents.status !== 'ready') throw new Error(contents.problem.reason)
  return contents
}

async function openCard(): Promise<StoredItem> {
  const result = await vault.read(CARD_PATH)
  if (result.status !== 'ready') throw new Error(result.problem.reason)
  return result.item
}

const withFront = (item: StoredItem, front: string) =>
  ({ kind: 'card', value: { ...(item.value as Card), front } }) satisfies VaultItem

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'mairu-vault-'))
  vault = new VaultFiles(root)
  await vault.createVault(VAULT)
  write(DECK_PATH, DECK_TEXT)
  write(CARD_PATH, CARD_TEXT)
})

afterEach(() => {
  vi.mocked(fs.rename).mockClear()
  rmSync(root, { recursive: true, force: true })
})

describe('mairu.json', () => {
  it('RNF-16: is created with the git files, always with LF', async () => {
    expect((await open()).vault.value).toEqual(VAULT)
    expect(disk('.gitattributes')).toMatch(/^\* text=auto eol=lf\n/)
    expect(disk('.gitignore')).toContain('*.tmp\n')
    expect(disk('mairu.json')).not.toContain('\r')
  })

  it('never replaces an existing vault or git file', async () => {
    const before = disk('mairu.json')
    expect(await vault.createVault({ ...VAULT, name: 'Outro' })).toEqual({ status: 'changed-outside' })
    expect(disk('mairu.json')).toBe(before)

    rmSync(join(root, 'mairu.json'))
    write('.gitignore', 'meu\n')
    expect(await vault.createVault(VAULT)).toMatchObject({ status: 'saved' })
    expect(disk('.gitignore')).toBe('meu\n')
  })

  it('keeps unknown fields when saved', async () => {
    write('mairu.json', JSON.stringify({ ...VAULT, format: 1, extra: 1, review: { ...VAULT.review, other: 2 } }))
    const { revision } = (await open()).vault
    expect(await vault.saveVault(revision, { ...VAULT, name: 'Novo' })).toMatchObject({ status: 'saved' })
    expect(JSON.parse(disk('mairu.json'))).toMatchObject({ name: 'Novo', extra: 1, review: { other: 2 } })
  })

  it('refuses invalid settings', async () => {
    const { revision } = (await open()).vault
    const invalid = { ...VAULT, review: { ...VAULT.review, retention: 1 } }
    expect(await vault.saveVault(revision, invalid)).toMatchObject({ status: 'rejected' })
  })

  it('only accepts the number of weights that FSRS-7 uses', async () => {
    const withWeights = (weights: number[]) =>
      write('mairu.json', JSON.stringify({ format: 1, ...VAULT, review: { ...VAULT.review, weights } }))
    withWeights([...FSRS7_DEFAULT_WEIGHTS])
    expect((await open()).vault.value.review.weights).toEqual(FSRS7_DEFAULT_WEIGHTS)
    withWeights(FSRS7_DEFAULT_WEIGHTS.slice(1))
    expect(await vault.readAll()).toMatchObject({ problem: { reason: 'invalid-field', detail: 'review.weights' } })
  })

  it('RN-54: neither reads nor writes a vault from a newer version', async () => {
    const item = await openCard()
    write('mairu.json', '{ "format": 2, "somethingNew": true }')
    const refused = { status: 'problem', problem: { path: 'mairu.json', reason: 'newer-format', detail: '2' } }
    expect(await vault.readAll()).toEqual(refused)
    expect(await vault.save(item, withFront(item, 'New'))).toEqual(refused)
    expect(await vault.create({ kind: 'card', value: NEW_CARD, parentPath: DECK_PATH })).toEqual(refused)
    expect(await vault.saveVault('any', VAULT)).toEqual(refused)
    expect(disk(CARD_PATH)).toBe(CARD_TEXT)
  })

  it.each([
    ['missing', null],
    ['git-conflict', '<<<<<<< HEAD\n{}\n=======\n{}\n>>>>>>> main\n'],
    ['invalid-json', '{'],
    ['invalid-field', '{}'],
  ])('does not open with the problem %s', async (reason, content) => {
    if (content === null) rmSync(join(root, 'mairu.json'))
    else write('mairu.json', content)
    expect(await vault.readAll()).toMatchObject({ status: 'problem', problem: { reason } })
  })
})

describe('reading the vault', () => {
  it('reads the items and ignores other files', async () => {
    write('decks/farol-a81c9d8e7f6g/cards/c5d6e7f8g9h0.md.12ab.tmp', 'half')
    write('decks/README.md', 'x')
    write('.git/decks/a/deck.md', 'x')
    const { items, problems } = await open()
    expect(problems).toEqual([])
    expect(items.map(({ kind, path, parentPath }) => ({ kind, path, parentPath }))).toEqual(
      expect.arrayContaining([
        { kind: 'deck', path: DECK_PATH, parentPath: null },
        { kind: 'card', path: CARD_PATH, parentPath: DECK_PATH },
      ]),
    )
    expect(items).toHaveLength(2)
  })

  it('RN-52: lists the files with problems and reads the others', async () => {
    write('decks/x/cards/a.md', CONFLICT)
    write('decks/x/cards/b.md', Buffer.from([0x2d, 0xff, 0xfe]))
    write('decks/x/cards/c.md', 'text')
    const { items, problems } = await open()
    expect(items).toHaveLength(2)
    expect(problems.map(({ path, reason }) => [path, reason]).sort()).toEqual([
      ['decks/x/cards/a.md', 'git-conflict'],
      ['decks/x/cards/b.md', 'invalid-encoding'],
      ['decks/x/cards/c.md', 'invalid-frontmatter'],
    ])
  })

  it('RN-52: lists every file that shares an id', async () => {
    const copy = CARD_PATH.replace('.md', ' (1).md')
    write(copy, CARD_TEXT)
    const { items, problems } = await open()
    expect(items.map((item) => item.path)).toEqual([DECK_PATH])
    expect(problems.map((problem) => problem.path).sort()).toEqual([CARD_PATH, copy].sort())
    expect(problems[0]).toMatchObject({ reason: 'duplicate-id', detail: 'c5d6e7f8g9h0' })
  })

  it.each(['../outside/deck.md', 'decks/../deck.md', 'decks\\a\\deck.md', 'C:/decks/a/deck.md', 'mairu.json'])(
    'never reads the path %s',
    async (path) => {
      await expect(vault.read(path)).rejects.toThrow('Not an item path')
    },
  )
})

describe('saving', () => {
  it.each([
    ['LF', CARD_TEXT],
    ['CRLF', CARD_TEXT.replaceAll('\n', '\r\n')],
    ['BOM', `\uFEFF${CARD_TEXT}`],
    ['no line break at the end', CARD_TEXT.trimEnd()],
  ])('RN-48: does not touch a file without changes (%s)', async (_, text) => {
    write(CARD_PATH, text)
    const item = await openCard()
    vi.mocked(fs.rename).mockClear()
    expect(await vault.save(item, item)).toMatchObject({ status: 'saved', stored: { revision: item.revision } })
    expect(disk(CARD_PATH)).toBe(text)
    expect(fs.rename).not.toHaveBeenCalled()
  })

  it('RNF-16: writes LF without BOM when a file is edited', async () => {
    write(CARD_PATH, `\uFEFF${CARD_TEXT.replaceAll('\n', '\r\n')}`)
    const item = await openCard()
    await vault.save(item, withFront(item, 'New\r\nline'))
    expect(disk(CARD_PATH)).toBe(CARD_TEXT.replace('Front', 'New\nline'))
  })

  it('returns the version needed for the next save', async () => {
    const item = await openCard()
    const first = await vault.save(item, withFront(item, 'One'))
    if (first.status !== 'saved') throw new Error(first.status)
    expect(await vault.save(first.stored, withFront(item, 'Two'))).toMatchObject({ status: 'saved' })
    expect(disk(CARD_PATH)).toBe(CARD_TEXT.replace('Front', 'Two'))
    expect(temporaries()).toEqual([])
  })

  it('does not overwrite a file changed outside the app', async () => {
    const item = await openCard()
    const changed = CARD_TEXT.replace('Back', 'Edited')
    write(CARD_PATH, changed)
    expect(await vault.save(item, withFront(item, 'New'))).toEqual({ status: 'changed-outside' })
    expect(disk(CARD_PATH)).toBe(changed)
  })

  it('does not bring back a file deleted outside the app', async () => {
    const item = await openCard()
    rmSync(join(root, CARD_PATH))
    expect(await vault.save(item, withFront(item, 'New'))).toEqual({ status: 'changed-outside' })
    expect(allFiles().some((path) => path.includes('c5d6e7f8g9h0'))).toBe(false)
  })

  it('RN-52: never touches a file with a git conflict', async () => {
    const item = await openCard()
    write(CARD_PATH, CONFLICT)
    expect(await vault.save(item, withFront(item, 'New'))).toMatchObject({
      status: 'problem',
      problem: { path: CARD_PATH, reason: 'git-conflict' },
    })
    expect(disk(CARD_PATH)).toBe(CONFLICT)
  })

  it('accepts only one of two saves made at the same time', async () => {
    const item = await openCard()
    const results = await Promise.all(['One', 'Two'].map((front) => vault.save(item, withFront(item, front))))
    expect(results.map((result) => result.status)).toEqual(['saved', 'changed-outside'])
    expect(disk(CARD_PATH)).toContain('One')
  })

  it('RNF-05: keeps the previous file when the save fails', async () => {
    const item = await openCard()
    vi.mocked(fs.rename).mockRejectedValueOnce(Object.assign(new Error('full'), { code: 'ENOSPC' }))
    await expect(vault.save(item, withFront(item, 'New'))).rejects.toThrow('full')
    expect(disk(CARD_PATH)).toBe(CARD_TEXT)
    expect(temporaries()).toEqual([])
    // Uma falha não trava as gravações seguintes.
    expect(await vault.save(item, withFront(item, 'New'))).toMatchObject({ status: 'saved' })
  })

  it('tries again when another program holds the file', async () => {
    const item = await openCard()
    vi.mocked(fs.rename).mockRejectedValueOnce(Object.assign(new Error('busy'), { code: 'EPERM' }))
    expect(await vault.save(item, withFront(item, 'New'))).toMatchObject({ status: 'saved' })
  })

  it('checks the file again before trying again', async () => {
    const item = await openCard()
    const changed = CARD_TEXT.replace('Back', 'Edited')
    vi.mocked(fs.rename).mockImplementationOnce(async () => {
      write(CARD_PATH, changed)
      throw Object.assign(new Error('busy'), { code: 'EBUSY' })
    })
    expect(await vault.save(item, withFront(item, 'New'))).toEqual({ status: 'changed-outside' })
    expect(disk(CARD_PATH)).toBe(changed)
  })
})

describe('creating', () => {
  it('RNF-16: names the folders and files as documented', async () => {
    const story = { id: 'k3f9a1b2c3d4', title: 'The Lighthouse!', audio: null, created: CREATED }
    await vault.create({ kind: 'story', value: { ...story, parts: [{ id: null, audio: null, text: 'Oi' }] } })
    await vault.create({
      kind: 'deck',
      value: { id: 'jp0000000000', name: '灯台', stories: [], created: CREATED, description: '' },
    })
    await vault.create({
      kind: 'listening',
      value: {
        id: 'm9n8b7v6c5x4', date: '2026-12-28', title: 'P', link: null, minutes: 5, comprehension: 3, notes: '',
      },
    })
    await vault.create({ kind: 'card', value: NEW_CARD, parentPath: DECK_PATH })
    await vault.create({
      kind: 'note',
      value: { id: 'n1m2b3v4c5x6', type: 'sticky', created: CREATED, text: 'Nota' },
      parentPath: 'stories/the-lighthouse-k3f9a1b2c3d4/story.md',
    })

    const { items, problems } = await open()
    expect(problems).toEqual([])
    expect(items.map((item) => item.path)).toEqual(
      expect.arrayContaining([
        'stories/the-lighthouse-k3f9a1b2c3d4/story.md',
        'stories/the-lighthouse-k3f9a1b2c3d4/notes/n1m2b3v4c5x6.md',
        'decks/jp0000000000/deck.md',
        'decks/farol-a81c9d8e7f6g/cards/newcard00000.md',
        'listening/2026/2026-12-28-m9n8b7v6c5x4.md',
      ]),
    )
  })

  it('never replaces an existing file', async () => {
    const value = { ...NEW_CARD, id: 'c5d6e7f8g9h0' }
    expect(await vault.create({ kind: 'card', value, parentPath: DECK_PATH })).toEqual({ status: 'changed-outside' })
    expect(disk(CARD_PATH)).toBe(CARD_TEXT)
  })

  it('does not create a card in a deck that no longer exists', async () => {
    rmSync(join(root, dirname(DECK_PATH)), { recursive: true })
    expect(await vault.create({ kind: 'card', value: NEW_CARD, parentPath: DECK_PATH })).toMatchObject({
      status: 'problem',
      problem: { path: DECK_PATH, reason: 'missing' },
    })
  })

  it('refuses an id that would leave the folder', async () => {
    const value = { ...NEW_CARD, id: '../../../out' }
    expect(await vault.create({ kind: 'card', value, parentPath: DECK_PATH })).toMatchObject({
      status: 'rejected',
      problem: { reason: 'invalid-field', detail: 'id' },
    })
  })
})
