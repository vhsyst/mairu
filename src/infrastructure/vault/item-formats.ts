import type { ItemByKind, ItemKind } from '../../application/ports'
import type { StoryPart } from '../../domain/stories/story'
import { translationIdOf } from '../../domain/stories/translation'
import {
  type Fields,
  isAudioPath,
  isId,
  readAudio,
  readClipText,
  readDate,
  readDateTime,
  readId,
  readIds,
  readInteger,
  readOptionalText,
  readRawText,
  readText,
} from './fields'
import type { FieldValues } from './frontmatter'
import { trimText } from './text'
import { VaultFileError } from './vault-file-error'

/** Como um tipo de item vira frontmatter e corpo, e o contrário. */
export interface ItemFormat<T> {
  read(fields: Fields, body: string): T
  /** O item como será lido de volta: textos aparados e ids que faltavam. */
  prepare(value: T, newId: () => string): T
  fields(value: T): FieldValues
  body(value: T): string
}

const PART_LINE = /^<!--[ \t]*part:.*$/gm
const PART_MARKER = /^<!--[ \t]*part:[ \t]*([a-z0-9]{12})(?:[ \t]+audio="([^"]*)")?[ \t]*-->[ \t]*$/
const BACK_MARKER = /^<!--[ \t]*back[ \t]*-->[ \t]*$/m

export const ITEM_FORMATS: { [K in ItemKind]: ItemFormat<ItemByKind[K]> } = {
  story: {
    read: (fields, body) => ({
      id: readId(fields, 'id'),
      title: readText(fields, 'title'),
      audio: readAudio(fields),
      created: readDateTime(fields, 'created'),
      parts: readParts(body),
    }),
    prepare: (story, newId) => ({
      ...story,
      parts: story.parts.map((part) => ({ ...part, id: part.id ?? newId(), text: trimText(part.text) })),
    }),
    fields: ({ id, title, audio, created }) => ({ id, title, audio, created }),
    body: ({ parts }) => parts.map(formatPart).join('\n\n'),
  },

  translation: {
    read(fields, body) {
      const story = readId(fields, 'story')
      const parts = readParts(body).flatMap(({ id, audio, text }) => {
        // Sem um marcador antes, não dá para saber de que parte é o texto.
        if (id === null) {
          if (text !== '') throw new VaultFileError('ambiguous-text')
          return []
        }
        if (audio !== null) throw new VaultFileError('invalid-marker', `part: ${id}`)
        return [{ part: id, text }]
      })
      return { id: translationIdOf(story), story, parts }
    },
    prepare: (translation) => ({
      ...translation,
      parts: translation.parts.map(({ part, text }) => ({ part, text: trimText(text) })),
    }),
    fields: ({ story }) => ({ story }),
    body: ({ parts }) => parts.map(({ part, text }) => formatPart({ id: part, audio: null, text })).join('\n\n'),
  },

  note: {
    read(fields, body) {
      const base = {
        id: readId(fields, 'id'),
        created: readDateTime(fields, 'created'),
        text: trimText(body),
      }
      const type = readText(fields, 'type')
      if (type === 'sticky') return { ...base, type }
      if (type !== 'highlight') throw new VaultFileError('invalid-field', 'type')
      return {
        ...base,
        type,
        part: readId(fields, 'part'),
        anchor: {
          quote: readText(fields, 'quote'),
          before: readRawText(fields, 'before'),
          after: readRawText(fields, 'after'),
          position: readInteger(fields, 'position', 0),
        },
        color: readText(fields, 'color'),
      }
    },
    prepare: (note) => ({ ...note, text: trimText(note.text) }),
    fields: (note): FieldValues =>
      note.type === 'sticky'
        ? { id: note.id, type: note.type, created: note.created }
        : {
            id: note.id,
            type: note.type,
            part: note.part,
            quote: note.anchor.quote,
            before: note.anchor.before,
            after: note.anchor.after,
            position: note.anchor.position,
            color: note.color,
            created: note.created,
          },
    body: ({ text }) => text,
  },

  deck: {
    read: (fields, body) => ({
      id: readId(fields, 'id'),
      name: readText(fields, 'name'),
      stories: readIds(fields, 'stories'),
      created: readDateTime(fields, 'created'),
      description: trimText(body),
    }),
    prepare: (deck) => ({ ...deck, description: trimText(deck.description) }),
    fields: ({ id, name, stories, created }) => ({ id, name, stories, created }),
    body: ({ description }) => description,
  },

  card: {
    read(fields, body) {
      const marker = BACK_MARKER.exec(body)
      return {
        id: readId(fields, 'id'),
        audio: readAudio(fields),
        clip: readClipText(fields),
        created: readDateTime(fields, 'created'),
        front: trimText(marker ? body.slice(0, marker.index) : body),
        back: marker ? trimText(body.slice(marker.index + marker[0].length)) : '',
      }
    },
    prepare: (card) => ({ ...card, front: trimText(card.front), back: trimText(card.back) }),
    fields: ({ id, audio, clip, created }) => ({ id, audio, clip, created }),
    body: ({ front, back }) => joinBlocks(front, '<!-- back -->', back),
  },

  listening: {
    read(fields, body) {
      const title = readOptionalText(fields, 'title')
      const link = readOptionalText(fields, 'link')
      // RN-37: pelo menos um dos dois.
      if (title === null && link === null) throw new VaultFileError('invalid-field', 'title')
      return {
        id: readId(fields, 'id'),
        date: readDate(fields, 'date'),
        title,
        link,
        minutes: readInteger(fields, 'minutes', 1),
        comprehension: readInteger(fields, 'comprehension', 1, 5),
        notes: trimText(body),
      }
    },
    prepare: (session) => ({ ...session, notes: trimText(session.notes) }),
    fields: ({ id, date, title, link, minutes, comprehension }) => ({
      id,
      date,
      title,
      link,
      minutes,
      comprehension,
    }),
    body: ({ notes }) => notes,
  },
}

function joinBlocks(...blocks: string[]): string {
  return blocks.filter((block) => block !== '').join('\n\n')
}

function formatPart({ id, audio, text }: StoryPart): string {
  const audioAttribute = audio === null ? '' : ` audio="${audio}"`
  return joinBlocks(`<!-- part: ${id}${audioAttribute} -->`, text)
}

function readParts(body: string): StoryPart[] {
  const lines = [...body.matchAll(PART_LINE)]
  const marked = lines.map((line, index) => {
    const [, id, audio = null] = PART_MARKER.exec(line[0]) ?? []
    if (!isId(id) || (audio !== null && !isAudioPath(audio))) throw new VaultFileError('invalid-marker', line[0])
    return { id, audio, text: trimText(body.slice(line.index + line[0].length, lines[index + 1]?.index)) }
  })
  const repeated = marked.find((part, index) => marked.findIndex(({ id }) => id === part.id) !== index)
  if (repeated) throw new VaultFileError('duplicate-id', repeated.id)

  // Texto antes do primeiro marcador, ou arquivo sem marcadores, também é uma parte.
  const loose = trimText(body.slice(0, lines[0]?.index))
  return loose === '' && marked.length > 0 ? marked : [{ id: null, audio: null, text: loose }, ...marked]
}
