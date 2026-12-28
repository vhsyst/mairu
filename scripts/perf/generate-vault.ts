import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface VaultSize {
  stories: number
  cards: number
  /** Revisões válidas. As desfeitas são geradas a mais. */
  reviews: number
  notesPerStory: number
  listeningSessions: number
}

/** O volume do RNF-04, com notas e sessões de MAR em quantidade plausível. */
export const FULL_SIZE: VaultSize = {
  stories: 500,
  cards: 20_000,
  reviews: 200_000,
  notesPerStory: 4,
  listeningSessions: 400,
}

/** Mude ao alterar o gerador: o vault em cache é refeito. */
export const GENERATOR_VERSION = 1

export const DEVICES = ['d1a2b3c4e5f6', 'd9z8y7x6w5v4'] as const

const HOUR = 3_600_000
const DAY = 24 * HOUR
/** Datas fixas, para o vault ser sempre igual: 24 meses até 2026-12-01, no fuso -03:00. */
const START = Date.parse('2024-12-01T00:00:00-03:00')
export const VAULT_END = Date.parse('2026-12-01T00:00:00-03:00')

const WORDS =
  'the old man climbed stairs light was already on when she opened door and saw water moving under bridge nobody had told them about storm that came from north during night'.split(
    ' ',
  )

export type Random = () => number

/** mulberry32: aleatório com semente, igual em qualquer máquina. */
export function createRandom(seed: number): Random {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

export function createId(random: Random): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 12; i++) id += alphabet[Math.floor(random() * alphabet.length)]
  return id
}

export function formatDate(instant: number): string {
  return `${new Date(instant - 3 * HOUR).toISOString().slice(0, 19)}-03:00`
}

/** Divide `total` em `parts` quantidades desiguais, com soma exata. A maioria dos cards recebe algo. */
function distribute(total: number, parts: number, random: Random): number[] {
  const weights = Array.from({ length: parts }, () => (random() < 0.05 ? 0 : 0.2 + random()))
  const sum = weights.reduce((a, b) => a + b, 0)
  const counts = weights.map((weight) => Math.floor((weight / sum) * total))
  let missing = total - counts.reduce((a, b) => a + b, 0)
  while (missing > 0) {
    const index = Math.floor(random() * parts)
    if (weights[index] === 0) continue
    counts[index] = (counts[index] ?? 0) + 1
    missing--
  }
  return counts
}

export function generateVault(root: string, size: VaultSize, seed = 1): void {
  const random = createRandom(seed)
  const id = () => createId(random)
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
  const sentence = (words: number) => {
    const text = Array.from({ length: words }, () => WORDS[Math.floor(random() * WORDS.length)]).join(' ')
    return `${text[0]?.toUpperCase()}${text.slice(1)}.`
  }
  const write = (path: string, content: string) => {
    const file = join(root, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, content)
  }

  const events: { at: number; device: string; line: string }[] = []
  const addEvent = (at: number, fields: Record<string, unknown>) => {
    // Cada dia é estudado em uma das instalações, como quem alterna entre dois computadores.
    const day = Math.floor((at - START) / DAY)
    const device = DEVICES[day % 3 === 0 ? 1 : 0]
    const eventId = id()
    events.push({ at, device, line: JSON.stringify({ id: eventId, ...fields, at: formatDate(at) }) })
    return eventId
  }

  write(
    'mairu.json',
    `${JSON.stringify(
      {
        format: 1,
        id: id(),
        name: 'Vault de teste',
        review: { newPerDay: 10, retention: 0.9, dayStart: '04:00', fsrs: 'FSRS-7', weights: null },
      },
      null,
      2,
    )}\n`,
  )

  const deckFolders: string[] = []
  for (let s = 0; s < size.stories; s++) {
    const storyId = id()
    const folder = `stories/story-${s}-${storyId}`
    const created = START + Math.floor((s / size.stories) * 23 * 30 * DAY)
    const parts = Array.from({ length: between(3, 8) }, () => id())
    const body = parts
      .map((part) => {
        const paragraphs = Array.from({ length: between(3, 6) }, () => sentence(between(30, 60)))
        return `<!-- part: ${part} -->\n\n${paragraphs.join('\n\n')}\n`
      })
      .join('\n')
    write(
      `${folder}/story.md`,
      `---\nid: ${storyId}\ntitle: Story ${s}\ncreated: ${formatDate(created)}\n---\n\n${body}`,
    )

    for (let n = 0; n < size.notesPerStory; n++) {
      const noteId = id()
      write(
        `${folder}/notes/${noteId}.md`,
        `---\nid: ${noteId}\ntype: highlight\npart: ${parts[n % parts.length]}\nquote: climbed the stairs\nbefore: "The old man "\nafter: "."\nposition: 12\ncolor: yellow\ncreated: ${formatDate(created + DAY)}\n---\n\n${sentence(8)}\n`,
      )
    }

    addEvent(created + HOUR, { type: 'story_started', story: storyId })
    parts.forEach((part, index) =>
      addEvent(created + (index + 1) * DAY, { type: 'part_read', story: storyId, part }),
    )

    const deckId = id()
    deckFolders.push(`decks/story-${s}-${deckId}`)
    write(
      `decks/story-${s}-${deckId}/deck.md`,
      `---\nid: ${deckId}\nname: Story ${s}\nstories: [${storyId}]\ncreated: ${formatDate(created)}\n---\n\n${sentence(6)}\n`,
    )
  }

  const reviewCounts = distribute(size.reviews, size.cards, random)
  reviewCounts.forEach((count, c) => {
    const cardId = id()
    const created = START + Math.floor(random() * 700) * DAY + 10 * HOUR
    write(
      `${deckFolders[c % deckFolders.length]}/cards/${cardId}.md`,
      `---\nid: ${cardId}\ncreated: ${formatDate(created)}\n---\n\n${sentence(between(6, 14))}\n\n<!-- back -->\n\n${sentence(between(6, 14))}\n`,
    )
    for (let r = 0; r < count; r++) {
      // Quadrático: revisões próximas no começo e espaçadas depois, como no FSRS.
      const progress = ((r + random()) / count) ** 2
      const at = created + Math.floor(progress * (VAULT_END - created - HOUR))
      const draw = random()
      const rating = draw < 0.12 ? 1 : draw < 0.27 ? 2 : draw < 0.87 ? 3 : 4
      if (random() < 0.01) {
        const target = addEvent(at, { type: 'review', card: cardId, rating: 1 })
        addEvent(at + 1000, { type: 'undo', target })
      }
      addEvent(at + 2000, { type: 'review', card: cardId, rating })
    }
  })

  for (let m = 0; m < size.listeningSessions; m++) {
    const sessionId = id()
    const date = formatDate(START + Math.floor((m / size.listeningSessions) * 730) * DAY).slice(0, 10)
    write(
      `listening/${date.slice(0, 4)}/${date}-${sessionId}.md`,
      `---\nid: ${sessionId}\ndate: ${date}\ntitle: Podcast ${m}\nminutes: ${between(10, 60)}\ncomprehension: ${between(1, 5)}\n---\n\n${sentence(10)}\n`,
    )
  }

  const files = new Map<string, string[]>()
  events.sort((a, b) => a.at - b.at)
  for (const event of events) {
    const path = `history/${formatDate(event.at).slice(0, 7)}/${event.device}.jsonl`
    const lines = files.get(path)
    if (lines) lines.push(event.line)
    else files.set(path, [event.line])
  }
  for (const [path, lines] of files) write(path, `${lines.join('\n')}\n`)
}

export interface PulledCard {
  /** Caminho do arquivo do card, relativo ao vault. */
  path: string
  id: string
}

/** Simula um `git pull`: os cards foram editados e revisados na outra instalação. */
export function simulatePull(root: string, cards: PulledCard[], random: Random): void {
  const lines = cards.map((card) => {
    appendFileSync(join(root, card.path), `\n${WORDS[Math.floor(random() * WORDS.length)]}\n`)
    return JSON.stringify({
      id: createId(random),
      type: 'review',
      card: card.id,
      rating: 1 + Math.floor(random() * 4),
      at: formatDate(VAULT_END - HOUR),
    })
  })
  appendFileSync(join(root, PULLED_HISTORY), `${lines.join('\n')}\n`)
}

/** Último mês do histórico da segunda instalação. */
export const PULLED_HISTORY = `history/2026-11/${DEVICES[1]}.jsonl`
