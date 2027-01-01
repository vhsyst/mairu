import { describe, expect, it } from 'vitest'
import type { VaultItem } from '../../application/ports'
import type { Card } from '../../domain/decks/card'
import type { Story } from '../../domain/stories/story'
import { formatItem, parseItem } from './item-file'

// Os exemplos de docs/formato-do-vault.md.
const STORY = `---
id: k3f9a1b2c3d4
title: The Lighthouse
audio: audio/the-lighthouse-1a2b3c4d.mp3
created: 2026-12-28T10:00:00-03:00
---

<!-- part: p7x2m4k8q1za audio="audio/part-1-9f8e7d6c.mp3" -->

The old man climbed the stairs.

<!-- part: p3c5v7b9n2ms -->

The light was already on.
`
const NOTE = `---
id: n1m2b3v4c5x6
type: highlight
part: p7x2m4k8q1za
quote: climbed the stairs
before: "The old man "
after: "."
position: 12
color: yellow
created: 2026-12-28T10:12:00-03:00
---

**climb** não precisa de "up" aqui.
`
const DECK = `---
id: a81c9d8e7f6g
name: The Lighthouse
stories: [k3f9a1b2c3d4]
created: 2026-12-28T10:20:00-03:00
---

Descrição opcional.
`
const CARD = `---
id: c5d6e7f8g9h0
audio: audio/climb-5a6b7c8d.mp3
created: 2026-12-28T10:21:00-03:00
---

He climbed the stairs.

<!-- back -->

Ele subiu as escadas.
`
const LISTENING = `---
id: m9n8b7v6c5x4
date: 2026-12-28
title: Podcast sobre faróis
link: https://exemplo.com/episodio
minutes: 35
comprehension: 3
---

"by the time" apareceu várias vezes.
`

const newId = () => 'newid0000000'

function edit<K extends VaultItem['kind']>(
  kind: K,
  text: string,
  changes: Partial<Extract<VaultItem, { kind: K }>['value']>,
): string {
  const item = parseItem(kind, text)
  const next = { kind, value: { ...item.value, ...changes } } as VaultItem
  return formatItem(next, { text, item }, newId).text
}

const read = <T>(kind: VaultItem['kind'], text: string) => parseItem(kind, text).value as T

describe.each([
  ['story', STORY],
  ['note', NOTE],
  ['deck', DECK],
  ['card', CARD],
  ['listening', LISTENING],
] as const)('%s', (kind, text) => {
  it('keeps every byte when nothing changed', () => {
    const item = parseItem(kind, text)
    expect(formatItem(structuredClone(item), { text, item }, newId).text).toBe(text)
  })

  it('writes a new file exactly as documented', () => {
    // As aspas de "." são opcionais no YAML.
    expect(formatItem(parseItem(kind, text), null, newId).text).toBe(text.replace('after: "."', 'after: .'))
  })
})

describe('reading', () => {
  it('reads every field of a story and its parts', () => {
    expect(read('story', STORY)).toEqual({
      id: 'k3f9a1b2c3d4',
      title: 'The Lighthouse',
      audio: 'audio/the-lighthouse-1a2b3c4d.mp3',
      created: '2026-12-28T10:00:00-03:00',
      parts: [
        { id: 'p7x2m4k8q1za', audio: 'audio/part-1-9f8e7d6c.mp3', text: 'The old man climbed the stairs.' },
        { id: 'p3c5v7b9n2ms', audio: null, text: 'The light was already on.' },
      ],
    })
  })

  it('keeps the spaces around a highlight', () => {
    expect(read('note', NOTE)).toMatchObject({ anchor: { before: 'The old man ', after: '.', position: 12 } })
  })

  it.each(['012345678901', '12345678e901'])('reads the id %s as text, not as a number', (id) => {
    const text = CARD.replace('c5d6e7f8g9h0', id)
    expect(read<Card>('card', text).id).toBe(id)
    expect(read<Card>('card', edit('card', text, { audio: null })).id).toBe(id)
  })

  it('treats a card without the marker as having an empty back', () => {
    const text = CARD.replace('<!-- back -->\n\nEle subiu as escadas.\n', '')
    expect(read('card', text)).toMatchObject({ front: 'He climbed the stairs.', back: '' })
    expect(edit('card', text, { back: 'Verso' })).toContain('stairs.\n\n<!-- back -->\n\nVerso\n')
  })

  it('RN-01: treats text without markers as one part, which gets an id when saved', () => {
    const text = STORY.replace(/<!-- part[^]*$/, 'Só um texto.\n')
    expect(read<Story>('story', text).parts).toEqual([{ id: null, audio: null, text: 'Só um texto.' }])
    expect(edit('story', text, { title: 'Novo' })).toContain('<!-- part: newid0000000 -->\n\nSó um texto.\n')
  })

  it('treats text before the first marker as a part', () => {
    const text = STORY.replace('<!-- part: p7x', 'Começo.\n\n<!-- part: p7x')
    expect(read<Story>('story', text).parts.map((part) => part.id)).toEqual([null, 'p7x2m4k8q1za', 'p3c5v7b9n2ms'])
  })
})

describe('RN-52: refuses files that are not valid', () => {
  it.each([
    ['no frontmatter', 'card', 'He climbed.', 'invalid-frontmatter'],
    ['broken YAML', 'deck', DECK.replace('[k3f9a1b2c3d4]', '[k3f9'), 'invalid-frontmatter'],
    ['repeated field', 'deck', DECK.replace('name:', 'name: Outro\nname:'), 'invalid-frontmatter'],
    ['id with a wrong size', 'card', CARD.replace('c5d6e7f8g9h0', 'c5d6'), 'invalid-field: id'],
    ['empty title', 'story', STORY.replace('The Lighthouse', ''), 'invalid-field: title'],
    ['date without time zone', 'card', CARD.replace('-03:00', ''), 'invalid-field: created'],
    ['day that does not exist', 'listening', LISTENING.replace('12-28', '02-30'), 'invalid-field: date'],
    ['comprehension above 5', 'listening', LISTENING.replace('sion: 3', 'sion: 6'), 'invalid-field: comprehension'],
    ['zero minutes', 'listening', LISTENING.replace('35', '0'), 'invalid-field: minutes'],
    ['RN-37: no title or link', 'listening', LISTENING.replace(/title.*\nlink.*\n/, ''), 'invalid-field: title'],
    ['unknown note type', 'note', NOTE.replace('type: highlight', 'type: other'), 'invalid-field: type'],
    ['audio outside the vault', 'card', CARD.replace('audio/climb', 'audio/../../climb'), 'invalid-field: audio'],
    ['audio with a drive', 'card', CARD.replace('audio/climb', 'C:/climb'), 'invalid-field: audio'],
    ['broken part marker', 'story', STORY.replace('p3c5v7b9n2ms', 'x'), 'invalid-marker'],
    ['translation without a marker', 'translation', '---\nstory: k3f9a1b2c3d4\n---\n\nSolta.\n', 'ambiguous-text'],
    ['translation with audio', 'translation', '---\nstory: k3f9a1b2c3d4\n---\n\n<!-- part: p7x2m4k8q1za audio="audio/a.mp3" -->\n', 'invalid-marker'],
    ['repeated part', 'story', STORY.replace('p3c5v7b9n2ms', 'p7x2m4k8q1za'), 'duplicate-id'],
  ] as const)('%s', (_, kind, text, message) => {
    expect(() => parseItem(kind, text)).toThrow(message)
  })
})

describe('editing', () => {
  it('keeps unknown fields, comments and quotes, and changes only the edited field', () => {
    const text = DECK.replace('name:', '# meu comentário\nlevel: 007\nempty:\ntags: ["a", b]\nname:')
    expect(edit('deck', text, { name: 'Farol' })).toBe(text.replace('The Lighthouse', 'Farol'))
  })

  it('keeps the frontmatter untouched when only the body changed', () => {
    const text = CARD.replace('audio: ', 'audio:    ').replace('id: c5', "id:   'c5").replace('g9h0', "g9h0'")
    expect(edit('card', text, { back: 'Ele subiu.' })).toBe(text.replace('Ele subiu as escadas.', 'Ele subiu.'))
  })

  it('keeps the body untouched when only a field changed', () => {
    const text = CARD.replace('stairs.\n\n', 'stairs.\n\n\n\n')
    expect(edit('card', text, { audio: null })).toBe(text.replace(/audio: .*\n/, ''))
  })

  it.each(['2024', 'null', 'yes: no', '# title', '"quoted"', ' spaces ', 'a\nb', '- x', '---'])(
    'reads back the title %j',
    (title) => {
      expect(read<Story>('story', edit('story', STORY, { title })).title).toBe(title)
    },
  )

  it('turns a highlight into a sticky note, dropping the highlight fields (RN-32)', () => {
    const item = parseItem('note', NOTE)
    const { id, created, text } = item.value as { id: string; created: string; text: string }
    const sticky: VaultItem = { kind: 'note', value: { type: 'sticky', id, created, text } }
    expect(formatItem(sticky, { text: NOTE, item }, newId).text).toBe(
      `---\nid: ${id}\ntype: sticky\ncreated: ${created}\n---\n\n${text}\n`,
    )
  })

  it.each([
    ['back marker in the front', 'card', CARD, { front: 'a\n<!-- back -->\nb' }],
    ['conflict marker', 'deck', DECK, { description: '<<<<<<< HEAD' }],
    ['part marker in a part', 'story', STORY, {
      parts: [{ id: 'p7x2m4k8q1za', audio: null, text: 'a\n<!-- part: p3c5v7b9n2ms -->\nb' }],
    }],
    ['no parts', 'story', STORY, { parts: [] }],
  ] as const)('refuses text that would be read back differently: %s', (_, kind, text, changes) => {
    expect(() => edit(kind, text, changes as object)).toThrow()
  })

  it('accepts a back marker in the middle of a line', () => {
    expect(() => edit('card', CARD, { front: 'use <!-- back --> aqui' })).not.toThrow()
  })
})
