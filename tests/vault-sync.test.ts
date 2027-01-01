import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { NewItem, StoredItemOf } from '../src/application/ports'
import { listProblems } from '../src/application/vaults/list-problems'
import { showStory } from '../src/application/stories/show-story'
import type { Card } from '../src/domain/decks/card'
import type { Rating, ReviewEvent } from '../src/domain/history/history-event'
import { buildDailyQueue } from '../src/domain/review/daily-queue'
import { createScheduler } from '../src/domain/review/schedule'
import { progressOf } from '../src/domain/stories/progress'
import { translationIdOf } from '../src/domain/stories/translation'
import type { Vault } from '../src/domain/vaults/vault'
import { syncIndex } from '../src/infrastructure/index/sync-index'
import { VaultIndex } from '../src/infrastructure/index/vault-index'
import { HistoryFiles } from '../src/infrastructure/vault/history-files'
import { VaultFiles } from '../src/infrastructure/vault/vault-files'

// Cada comando do git é um processo, e no Windows isso é lento.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 })

const TODAY = '2026-12-12'
const at = (time: string, day = TODAY, offset = '-03:00') => `${day}T${time}:00.000${offset}`
const id = (name: string) => name.padEnd(12, '0')
const DECK_PATH = `decks/farol-${id('deck')}/deck.md`
const STORY_PATH = `stories/farol-${id('story')}/story.md`
const cardPath = (name: string) => `decks/farol-${id('deck')}/cards/${id(name)}.md`

const VAULT: Vault = {
  id: id('vault'),
  name: 'Inglês',
  review: { newPerDay: 4, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null },
}

const newCard = (name: string, created: string): NewItem => ({
  kind: 'card',
  parentPath: DECK_PATH,
  value: { id: id(name), audio: null, clip: null, created, front: `Front of ${name}`, back: `Back of ${name}` },
})
const review = (event: string, card: string, rating: Rating, when: string): ReviewEvent => ({
  id: id(event),
  type: 'review',
  card: id(card),
  rating,
  at: when,
})

let folder: string
let computers: Computer[]
let a: Computer
let b: Computer

/** Sem a configuração, os hooks e a assinatura desta máquina. */
function runGit(cwd: string, ...args: string[]) {
  const inherited = Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('GIT_'))
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...Object.fromEntries(inherited),
      GIT_CONFIG_GLOBAL: join(folder, 'gitconfig'),
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_TERMINAL_PROMPT: '0',
      LC_ALL: 'C',
    },
  })
  if (result.error) throw new Error('Este teste precisa do git instalado e no PATH.', { cause: result.error })
  return { ok: result.status === 0, output: result.stdout + result.stderr }
}

function git(cwd: string, ...args: string[]): string {
  const { ok, output } = runGit(cwd, ...args)
  if (!ok) throw new Error(`git ${args.join(' ')}\n${output}`)
  return output.trim()
}

/** Uma instalação do app, com o seu clone do vault e o seu índice. */
class Computer {
  readonly root: string
  readonly files: VaultFiles
  readonly history: HistoryFiles
  readonly index: VaultIndex

  constructor(name: string) {
    this.root = join(folder, name)
    this.files = new VaultFiles(this.root)
    this.history = new HistoryFiles(this.root, id(`device${name}`))
    this.index = new VaultIndex(this.root, join(folder, `${name}.sqlite`), syncIndex)
    computers.push(this)
  }

  async create(...items: NewItem[]) {
    for (const item of items) expect(await this.files.create(item)).toMatchObject({ status: 'saved' })
  }

  async card(name: string): Promise<StoredItemOf<'card'>> {
    const result = await this.files.read(cardPath(name))
    if (result.status !== 'ready' || result.item.kind !== 'card') throw new Error(`Cannot read ${name}`)
    return result.item
  }

  async editCard(name: string, change: Partial<Card>) {
    const stored = await this.card(name)
    const saved = await this.files.save(stored, { kind: 'card', value: { ...stored.value, ...change } })
    expect(saved).toMatchObject({ status: 'saved' })
  }

  async editPart(part: number, text: string) {
    const result = await this.files.read(STORY_PATH)
    if (result.status !== 'ready' || result.item.kind !== 'story') throw new Error('Cannot read the story')
    const { value } = result.item
    const parts = value.parts.map((current, index) => (index === part ? { ...current, text } : current))
    const saved = await this.files.save(result.item, { kind: 'story', value: { ...value, parts } })
    expect(saved).toMatchObject({ status: 'saved' })
  }

  async answer(...events: Parameters<HistoryFiles['append']>[0][]) {
    for (const event of events) expect(await this.history.append(event)).toMatchObject({ status: 'saved' })
  }

  commit() {
    git(this.root, 'add', '--all')
    git(this.root, 'commit', '--quiet', '--message', 'Study')
  }

  commitIfNeeded() {
    git(this.root, 'add', '--all')
    runGit(this.root, 'commit', '--quiet', '--message', 'Merge')
  }

  pull() {
    return runGit(this.root, 'pull', '--no-rebase', '--no-edit')
  }

  push() {
    git(this.root, 'push', '--quiet')
  }

  /** O que o app mostra depois de perceber o `git pull`. */
  async open() {
    expect(await this.index.sync()).toMatchObject({ status: 'ready' })
    const byPath = (x: { path: string }, y: { path: string }) => (x.path < y.path ? -1 : 1)
    const kinds = ['story', 'translation', 'note', 'deck', 'card', 'listening'] as const
    const cards = this.index.cards().sort((x, y) => (x.id < y.id ? -1 : 1))
    const queue = buildDailyQueue(cards, { today: TODAY, newPerDay: VAULT.review.newPerDay })
    const ids = (queued: { id: string }[]) => queued.map((card) => card.id)
    return {
      // Inclui a `revision`: os arquivos são iguais byte a byte.
      items: kinds.flatMap((kind) => this.index.items(kind)).sort(byPath),
      cards,
      problems: this.index.problems(),
      queue: { reviewAgain: ids(queue.reviewAgain), due: ids(queue.due), new: ids(queue.new) },
    }
  }
}

/** Os dois já fizeram seus commits: A envia, B junta e envia, A recebe. */
function syncBoth() {
  a.push()
  const merge = b.pull()
  expect(merge.ok, merge.output).toBe(true)
  // Sem dois pais, os lados não teriam mudado em paralelo.
  expect(git(b.root, 'rev-list', '--parents', '--max-count=1', 'HEAD').split(' ')).toHaveLength(3)
  b.push()
  const update = a.pull()
  expect(update.ok, update.output).toBe(true)
  expectSameCommit()
}

function expectSameCommit() {
  for (const { root } of [a, b]) expect(git(root, 'status', '--porcelain')).toBe('')
  expect(git(a.root, 'rev-parse', 'HEAD')).toBe(git(b.root, 'rev-parse', 'HEAD'))
}

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-git-'))
  computers = []
  // Com `autocrlf`, só o .gitattributes do vault mantém o LF.
  writeFileSync(
    join(folder, 'gitconfig'),
    '[user]\n\tname = Test\n\temail = test@example.invalid\n[core]\n\tautocrlf = true\n[commit]\n\tgpgsign = false\n',
  )

  git(folder, 'init', '--quiet', '--initial-branch=main', 'first')
  const first = new Computer('first')
  expect(await first.files.createVault(VAULT)).toMatchObject({ status: 'saved' })
  const created = at('10:00', '2026-12-01')
  await first.create(
    { kind: 'deck', value: { id: id('deck'), name: 'Farol', stories: [id('story')], created, description: '' } },
    {
      kind: 'story',
      value: {
        id: id('story'),
        title: 'Farol',
        audio: null,
        created,
        parts: [
          { id: id('part1'), audio: null, text: 'The old man climbed the stairs.' },
          { id: id('part2'), audio: null, text: 'The light was already on.' },
        ],
      },
    },
    ...['old1', 'old2', 'old3', 'old4', 'new1', 'new2', 'new3'].map((name, minute) =>
      newCard(name, at(`10:0${minute}`, '2026-12-01')),
    ),
  )
  await first.answer(
    review('r1', 'old1', 2, at('11:00', '2026-12-01')),
    review('r2', 'old2', 2, at('11:00', '2026-12-02')),
    review('r3', 'old3', 2, at('11:00', '2026-12-03')),
    review('r4', 'old4', 2, at('11:00', '2026-12-04')),
  )
  first.commit()

  git(folder, 'clone', '--quiet', '--bare', 'first', 'remote.git')
  for (const name of ['a', 'b']) git(folder, 'clone', '--quiet', 'remote.git', name)
  a = new Computer('a')
  b = new Computer('b')

  // Os dois começam iguais e com o índice pronto, como no app já aberto.
  const before = await a.open()
  expect(await b.open()).toEqual(before)
  expect(before.queue).toEqual({
    reviewAgain: [],
    due: ['old1', 'old2', 'old3', 'old4'].map(id),
    new: ['new1', 'new2', 'new3'].map(id),
  })
})

afterEach(async () => {
  for (const { index } of computers) await index.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
})

it('RNF-15, RN-50: parallel changes merge cleanly, and both sides get the same daily deck', async () => {
  const session = { date: TODAY, link: null, minutes: 30, comprehension: 3, notes: '' }

  await a.create(newCard('madeina', at('12:00')))
  await a.create({ kind: 'listening', value: { ...session, id: id('session1'), title: 'Podcast A' } })
  await a.editCard('old1', { front: 'Edited on A' })
  await a.editPart(0, 'The young man climbed the stairs.')
  await a.answer(review('a1', 'old2', 1, at('09:00')), review('a2', 'new1', 3, at('09:01')))
  a.commit()

  await b.create(newCard('madeinb', at('11:00')))
  await b.create({ kind: 'listening', value: { ...session, id: id('session2'), title: 'Podcast B' } })
  await b.editCard('new2', { back: 'Edited on B' })
  await b.editPart(1, 'The light was off.')
  await b.answer(
    review('b1', 'new3', 1, at('08:00')),
    review('b2', 'old3', 4, at('08:01')),
    review('b3', 'old4', 4, at('08:02')),
    { id: id('b4'), type: 'undo', target: id('b3'), at: at('08:03') },
  )
  b.commit()

  syncBoth()
  const shown = await a.open()
  expect(await b.open()).toEqual(shown)

  expect(shown.problems).toEqual([])
  expect(shown.queue).toEqual({
    // Um Pular de cada lado, do mais antigo ao mais novo.
    reviewAgain: ['new3', 'old2'].map(id),
    // `old3` foi respondido em B. A resposta de `old4` foi desfeita.
    due: ['old1', 'old4'].map(id),
    // RN-20: cada lado começou um novo, e sobram 2 dos 4. `madeina` fica de fora.
    new: ['new2', 'madeinb'].map(id),
  })
  expect(shown.cards).toHaveLength(9)
  expect(a.index.items('listening')).toHaveLength(2)
  expect((await b.card('old1')).value.front).toBe('Edited on A')
  expect((await a.card('new2')).value.back).toBe('Edited on B')
  expect(a.index.items('story')[0]?.value.parts.map(({ text }) => text)).toEqual([
    'The young man climbed the stairs.',
    'The light was off.',
  ])
})

it('RNF-15: parts read, notes and different parts edited on both sides come together', async () => {
  const created = at('09:00')
  const base = { kind: 'note', parentPath: STORY_PATH } as const
  const anchor = { quote: 'old man', before: 'The ', after: ' climbed the stairs.', position: 4 }
  const event = (name: string, time: string) => ({ id: id(name), story: id('story'), at: at(time) })

  await a.create({
    ...base,
    value: { id: id('notea'), type: 'highlight', part: id('part1'), anchor, color: 'yellow', created, text: 'From A.' },
  })
  await a.editPart(1, 'The light was off.')
  await a.answer(
    { ...event('a1', '09:00'), type: 'story_started' },
    { ...event('a2', '09:01'), type: 'part_read', part: id('part1') },
  )
  a.commit()

  await b.create({ ...base, value: { id: id('noteb'), type: 'sticky', created, text: 'From B.' } })
  await b.editPart(0, 'The old man climbed the hill.')
  await b.answer({ ...event('b1', '08:00'), type: 'part_read', part: id('part2') })
  b.commit()

  syncBoth()
  const shown = await a.open()
  expect(await b.open()).toEqual(shown)
  expect(shown.problems).toEqual([])
  for (const { index } of [a, b]) {
    const [story] = index.items('story')
    expect(story!.value.parts.map(({ text }) => text)).toEqual(['The old man climbed the hill.', 'The light was off.'])
    expect(index.notesOf(STORY_PATH).map(({ value }) => value.text).sort()).toEqual(['From A.', 'From B.'])
    expect(progressOf(story!.value.parts, index.storyEvents(id('story')))).toMatchObject({
      status: 'reading',
      read: [true, true],
    })
  }
})

it('RNF-15, RN-64: the original edited on one side and the translation on the other come together', async () => {
  const translation = (text: string): NewItem => ({
    kind: 'translation',
    parentPath: STORY_PATH,
    value: { id: translationIdOf(id('story')), story: id('story'), parts: [{ part: id('part2'), text }] },
  })
  await a.editPart(1, 'The light was off.')
  a.commit()
  await b.create(translation('A luz já estava acesa.'))
  b.commit()

  syncBoth()
  const shown = await a.open()
  expect(await b.open()).toEqual(shown)
  expect(shown.problems).toEqual([])
  expect(showStory(a.index, id('story'))?.parts).toMatchObject([
    { text: 'The old man climbed the stairs.', translation: null },
    { text: 'The light was off.', translation: 'A luz já estava acesa.' },
  ])
})

it('RNF-16: the files keep LF after a clone, even with autocrlf', () => {
  const paths = readdirSync(b.root, { recursive: true, encoding: 'utf8' }).filter(
    (path) => !/^\.git([\\/]|$)/.test(path) && statSync(join(b.root, path)).isFile(),
  )
  expect(paths).toHaveLength(13)
  for (const path of paths) expect(readFileSync(join(b.root, path), 'utf8'), path).not.toContain('\r')
})

it('RN-51: both answers to the same card count, in the order they happened', async () => {
  // Como texto, a resposta de B parece a última. Como instante, ela veio meia hora antes.
  const onA = review('a1', 'old1', 3, at('09:00'))
  const onB = review('b1', 'old1', 1, at('13:30', TODAY, '+02:00'))
  await a.answer(onA)
  a.commit()
  await b.answer(onB)
  b.commit()

  syncBoth()
  const shown = await a.open()
  expect(await b.open()).toEqual(shown)

  const scheduler = await createScheduler(VAULT.review)
  const first = review('r1', 'old1', 2, at('11:00', '2026-12-01'))
  expect(a.index.scheduleOf(id('old1'))).toEqual(scheduler.scheduleOf([first, onB, onA]))
  expect(a.index.scheduleOf(id('old1'))).not.toEqual(scheduler.scheduleOf([first, onA]))
  // O Pular de B não foi a última resposta.
  expect(shown.queue.reviewAgain).toEqual([])
})

it('RN-52: the same card edited on both sides is a problem until the conflict is solved', async () => {
  const path = cardPath('old1')
  await a.editCard('old1', { front: 'Edited on A' })
  a.commit()
  a.push()
  await b.editCard('old1', { front: 'Edited on B' })
  b.commit()
  const stored = await b.card('old1')

  const merge = b.pull()
  expect(merge.ok).toBe(false)
  expect(merge.output).toContain('CONFLICT')
  const conflicted = readFileSync(join(b.root, path), 'utf8')

  const during = await b.open()
  expect(during.problems).toEqual([{ path, reason: 'git-conflict', detail: null }])
  expect(during.queue.due).toEqual(['old2', 'old3', 'old4'].map(id))
  expect(await b.files.save(stored, stored)).toMatchObject({ status: 'problem', problem: { reason: 'git-conflict' } })
  expect(readFileSync(join(b.root, path), 'utf8')).toBe(conflicted)
  // O resto do vault continua funcionando.
  await b.answer(review('b1', 'old2', 1, at('09:00')))

  git(b.root, 'checkout', '--theirs', '--', path)
  b.commit()
  b.push()
  expect(a.pull().ok).toBe(true)
  expectSameCommit()

  const shown = await a.open()
  expect(await b.open()).toEqual(shown)
  expect(shown.problems).toEqual([])
  expect((await b.card('old1')).value.front).toBe('Edited on A')
  expect(shown.queue).toMatchObject({ reviewAgain: [id('old2')], due: ['old1', 'old3', 'old4'].map(id) })
})

it('RF-52, RN-52: the list shows a git conflict and a repeated id until they are fixed', async () => {
  await a.editCard('old1', { front: 'Edited on A' })
  a.commit()
  a.push()
  await b.editCard('old1', { front: 'Edited on B' })
  b.commit()
  expect(b.pull().ok).toBe(false)

  const original = cardPath('new1')
  const copy = `decks/outro-${id('deck2')}/cards/${id('new1')}.md`
  mkdirSync(dirname(join(b.root, copy)), { recursive: true })
  copyFileSync(join(b.root, original), join(b.root, copy))
  const contents = () => [original, copy, cardPath('old1')].map((path) => readFileSync(join(b.root, path), 'utf8'))
  const before = contents()

  await b.open()
  const repeated = { reason: 'duplicate-id', detail: id('new1') }
  expect(listProblems(b.index)).toEqual([
    { path: original, ...repeated, sameId: [copy] },
    { path: cardPath('old1'), reason: 'git-conflict', detail: null, sameId: [] },
    { path: copy, ...repeated, sameId: [original] },
  ])
  // Mostrar não corrige nada.
  expect(contents()).toEqual(before)

  rmSync(join(b.root, copy))
  git(b.root, 'checkout', '--theirs', '--', cardPath('old1'))
  await b.open()
  expect(listProblems(b.index)).toEqual([])
  expect(b.index.cards()).toHaveLength(7)
})

it('RN-62: a card moved to another deck on each side shows as a repeated id, and no file is lost', async () => {
  const [left, right] = ['left', 'right'].map((name) => `decks/${name}-${id(name)}/deck.md`) as [string, string]
  for (const name of ['left', 'right'])
    await a.create({ kind: 'deck', value: { id: id(name), name, stories: [], created: at('10:00'), description: '' } })
  a.commit()
  a.push()
  expect(b.pull().ok).toBe(true)

  const text = readFileSync(join(a.root, cardPath('old1')), 'utf8')
  expect(await a.files.moveCard(await a.card('old1'), left)).toMatchObject({ status: 'moved' })
  a.commit()
  a.push()
  expect(await b.files.moveCard(await b.card('old1'), right)).toMatchObject({ status: 'moved' })
  b.commit()
  // O git pode juntar os dois sozinho ou parar em um conflito, que quem usa resolve ficando com os dois.
  b.pull()
  b.commitIfNeeded()

  const paths = [left, right].map((deck) => deck.replace('deck.md', `cards/${id('old1')}.md`)) as [string, string]
  await b.open()
  const repeated = { reason: 'duplicate-id', detail: id('old1') }
  expect(listProblems(b.index)).toEqual([
    { path: paths[0], ...repeated, sameId: [paths[1]] },
    { path: paths[1], ...repeated, sameId: [paths[0]] },
  ])
  for (const path of paths) expect(readFileSync(join(b.root, path), 'utf8')).toBe(text)

  // Apagar um dos dois resolve, e as revisões continuam valendo.
  rmSync(join(b.root, paths[1]))
  const { problems, queue } = await b.open()
  expect(problems).toEqual([])
  expect(queue.due).toContain(id('old1'))
})

it('RF-52: an id repeated inside one story names no other file, and a history line has its number', async () => {
  const story = join(b.root, STORY_PATH)
  writeFileSync(story, readFileSync(story, 'utf8').replace(id('part2'), id('part1')))
  const [history] = readdirSync(join(b.root, 'history', '2026-12'))
  const path = `history/2026-12/${history}`
  writeFileSync(join(b.root, path), `not json\n${readFileSync(join(b.root, path), 'utf8')}`)

  await b.open()
  expect(listProblems(b.index)).toEqual([
    { path, line: 1, reason: 'invalid-json', detail: null, sameId: [] },
    { path: STORY_PATH, reason: 'duplicate-id', detail: id('part1'), sameId: [] },
  ])
})
