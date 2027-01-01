import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { NewItem } from '../../src/application/ports'
import type { HistoryEvent } from '../../src/domain/history/history-event'
import { translationIdOf } from '../../src/domain/stories/translation'
import { AudioFiles } from '../../src/infrastructure/audio/audio-files'
import { syncIndex } from '../../src/infrastructure/index/sync-index'
import { VaultIndex } from '../../src/infrastructure/index/vault-index'
import { HistoryFiles } from '../../src/infrastructure/vault/history-files'
import { VaultFiles } from '../../src/infrastructure/vault/vault-files'
import { describeVault } from './describe-vault'

const id = (name: string) => name.padEnd(12, '0')
const STORY = id('story1')
const OTHER_STORY = id('story2')
const [PART_1, PART_2, PART_3] = [id('part1'), id('part2'), id('part3')]
const STORY_PATH = `stories/the-lighthouse-${STORY}/story.md`
const DECK_PATH = `decks/the-lighthouse-${id('deck1')}/deck.md`

/**
 * Cria em `target` um vault fictício com todos os tipos de arquivo e de evento desta versão, e o
 * `expected.json` com o que ela entende dele. Ao criar um tipo ou campo novo no vault, inclua-o aqui.
 */
export async function createVersionVault(target: string): Promise<void> {
  if (existsSync(target)) throw new Error(`Já existe: ${target}. O vault de uma versão publicada nunca é refeito.`)
  const root = join(target, 'vault')
  const temporary = mkdtempSync(join(tmpdir(), 'mairu-compat-'))
  mkdirSync(root, { recursive: true })
  try {
    const files = new VaultFiles(root)
    expectSaved(
      await files.createVault({
        id: id('vault'),
        name: 'Inglês',
        review: { newPerDay: 7, retention: 0.88, dayStart: '05:00', fsrs: 'FSRS-7', weights: null },
      }),
    )
    const source = join(temporary, 'The lighthouse.wav')
    writeFileSync(source, createWav())
    const audio = await new AudioFiles(root, () => Promise.reject(new Error('unexpected'))).add(source)
    if (audio.status !== 'added') throw new Error(`Áudio recusado: ${audio.reason}`)

    for (const item of createItems(audio.path)) expectSaved(await files.create(item))
    for (const [device, events] of Object.entries(EVENTS)) {
      const history = new HistoryFiles(root, id(device))
      for (const event of events) expectSaved(await history.append(event))
    }

    const index = new VaultIndex(root, join(temporary, 'index.sqlite'), syncIndex)
    try {
      const expected = await describeVault(index)
      if (expected.problems.length > 0) throw new Error(`Vault com problemas: ${JSON.stringify(expected.problems)}`)
      writeFileSync(join(target, 'expected.json'), `${JSON.stringify(expected, null, 2)}\n`)
    } finally {
      await index.close()
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true, maxRetries: 5 })
  }
}

function expectSaved(result: { status: string }): void {
  if (result.status !== 'saved') throw new Error(`Não foi gravado: ${JSON.stringify(result)}`)
}

function createItems(audio: string): NewItem[] {
  const created = '2026-11-02T10:00:00-03:00'
  const note = { kind: 'note', parentPath: STORY_PATH } as const
  const card = (name: string, minute: string, front: string, back: string, cardAudio: string | null, clip: string | null = null): NewItem => ({
    kind: 'card',
    parentPath: DECK_PATH,
    value: { id: id(name), audio: cardAudio, clip, created: `2026-11-02T11:${minute}:00-03:00`, front, back },
  })
  return [
    {
      kind: 'story',
      value: {
        id: STORY,
        title: 'The Lighthouse',
        audio,
        created,
        parts: [
          { id: PART_1, audio, text: 'The old man **climbed** the stairs.' },
          { id: PART_2, audio: null, text: 'The light was already on.\n\nNobody had told him: "Wait."' },
        ],
      },
    },
    {
      kind: 'story',
      value: {
        id: OTHER_STORY,
        title: '灯台の話',
        audio: null,
        created,
        parts: [{ id: PART_3, audio: null, text: '老人は階段を上った。' }],
      },
    },
    {
      ...note,
      value: {
        id: id('note1'),
        type: 'highlight',
        part: PART_1,
        anchor: { quote: 'climbed the stairs', before: 'The old man ', after: '.', position: 12 },
        color: 'yellow',
        created,
        text: '**climb** não precisa de "up" aqui.',
      },
    },
    {
      ...note,
      value: {
        id: id('note2'),
        type: 'highlight',
        part: PART_2,
        anchor: { quote: 'already', before: 'The light was ', after: ' on. Nobody', position: 14 },
        color: 'yellow',
        created,
        text: '',
      },
    },
    { ...note, value: { id: id('note3'), type: 'sticky', created, text: 'Reler em voz alta.' } },
    {
      kind: 'translation',
      parentPath: STORY_PATH,
      value: {
        id: translationIdOf(STORY),
        story: STORY,
        parts: [{ part: PART_1, text: 'O velho **subiu** as escadas.' }],
      },
    },
    {
      kind: 'deck',
      value: { id: id('deck1'), name: 'The Lighthouse', stories: [STORY], created, description: 'Palavras do farol.' },
    },
    { kind: 'deck', value: { id: id('deck2'), name: 'Vazio', stories: [], created, description: '' } },
    card('card1', '01', 'He climbed the stairs.', 'Ele subiu as escadas.', audio),
    card('card2', '02', 'already', 'já', null),
    card('card3', '03', 'by the time', '', null),
    card('card4', '04', '', 'Só o áudio na frente.', audio, `0-0.1 ${audio}`),
    card('card5', '05', 'never reviewed', 'nunca revisado', null),
    {
      kind: 'listening',
      value: {
        id: id('listening1'),
        date: '2026-11-03',
        title: 'Podcast sobre faróis',
        link: 'https://example.com/episode',
        minutes: 35,
        comprehension: 3,
        notes: '"by the time" apareceu várias vezes.',
      },
    },
    {
      kind: 'listening',
      value: {
        id: id('listening2'),
        date: '2026-12-01',
        title: null,
        link: 'https://example.com/video',
        minutes: 5,
        comprehension: 5,
        notes: '',
      },
    },
  ]
}

const review = (name: string, card: string, rating: 1 | 2 | 3 | 4, at: string): HistoryEvent => ({
  id: id(name),
  type: 'review',
  card: id(card),
  rating,
  at,
})
const story = (
  name: string,
  type: 'story_started' | 'story_finished' | 'story_reopened' | 'story_reread',
  at: string,
  target = STORY,
): HistoryEvent => ({ id: id(name), type, story: target, at })
const part = (name: string, type: 'part_read' | 'part_unread', target: string, at: string): HistoryEvent => ({
  id: id(name),
  type,
  story: STORY,
  part: target,
  at,
})

/** Duas instalações, em dois meses e dois fusos. */
const EVENTS: Record<string, HistoryEvent[]> = {
  device1: [
    story('s1', 'story_started', '2026-11-03T09:00:00.000-03:00'),
    part('p1', 'part_read', PART_1, '2026-11-03T09:05:00.000-03:00'),
    part('p2', 'part_read', PART_2, '2026-11-03T09:10:00.000-03:00'),
    part('p3', 'part_unread', PART_2, '2026-11-03T09:11:00.000-03:00'),
    part('p4', 'part_read', PART_2, '2026-11-03T09:12:00.000-03:00'),
    story('s2', 'story_finished', '2026-11-03T09:13:00.000-03:00'),
    story('s3', 'story_reopened', '2026-11-03T09:14:00.000-03:00'),
    story('s4', 'story_finished', '2026-11-03T09:15:00.000-03:00'),
    review('r1', 'card1', 3, '2026-11-03T10:00:00.120-03:00'),
    review('r2', 'card2', 1, '2026-11-03T10:01:00.000-03:00'),
    review('r3', 'card3', 4, '2026-11-03T10:02:00.000-03:00'),
    // Desfeita: vale só a resposta seguinte.
    review('r4', 'card4', 4, '2026-11-03T10:03:00.000-03:00'),
    { id: id('u1'), type: 'undo', target: id('r4'), at: '2026-11-03T10:03:05.000-03:00' },
    review('r5', 'card4', 2, '2026-11-03T10:03:10.000-03:00'),
    // Madrugada: ainda é o dia de estudo anterior.
    review('r6', 'card1', 3, '2026-11-08T02:30:00.000-03:00'),
    review('r7', 'card1', 2, '2026-12-01T20:00:00.000-03:00'),
  ],
  device2: [
    review('r8', 'card2', 3, '2026-11-04T15:00:00.000+01:00'),
    // Um card que não existe mais.
    review('r9', 'deleted', 3, '2026-11-04T15:01:00.000+01:00'),
    story('s5', 'story_reread', '2026-11-20T18:00:00.000+01:00'),
    part('p5', 'part_read', PART_1, '2026-11-20T18:10:00.000+01:00'),
    story('s6', 'story_started', '2026-12-01T18:00:00.000+01:00', OTHER_STORY),
    review('ra', 'card2', 1, '2026-12-01T19:00:00.000+01:00'),
  ],
}

/** Um décimo de segundo de silêncio. */
function createWav(): Buffer {
  const [rate, size] = [8000, 800]
  const file = Buffer.alloc(44 + size, 128)
  file.write('RIFF', 0)
  file.writeUInt32LE(36 + size, 4)
  file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(1, 22)
  file.writeUInt32LE(rate, 24)
  file.writeUInt32LE(rate, 28)
  file.writeUInt16LE(1, 32)
  file.writeUInt16LE(8, 34)
  file.write('data', 36)
  file.writeUInt32LE(size, 40)
  return file
}
