import { isDeepStrictEqual } from 'node:util'
import type { HistoryEvent, Rating } from '../../domain/history/history-event'
import { type Fields, readDateTime, readId, readText } from './fields'
import { parseJson } from './json'
import { VaultFileError } from './vault-file-error'

const EVENT_TYPES: ReadonlySet<HistoryEvent['type']> = new Set([
  'review',
  'undo',
  'part_read',
  'part_unread',
  'story_started',
  'story_finished',
  'story_reopened',
  'story_reread',
])

/** `null` se o tipo é desconhecido: o evento veio de uma versão mais nova do app (RN-86). */
export function parseEvent(line: string): HistoryEvent | null {
  const fields = parseJson(line)
  const type = readText(fields, 'type') as HistoryEvent['type']
  // Antes dos outros campos, que em um tipo novo podem ter outras regras.
  if (!EVENT_TYPES.has(type)) return null
  const id = readId(fields, 'id')
  const at = readDateTime(fields, 'at')
  switch (type) {
    case 'review':
      return { id, type, card: readId(fields, 'card'), rating: readRating(fields), at }
    case 'undo':
      return { id, type, target: readId(fields, 'target'), at }
    case 'part_read':
    case 'part_unread':
      return { id, type, story: readId(fields, 'story'), part: readId(fields, 'part'), at }
    case 'story_started':
    case 'story_finished':
    case 'story_reopened':
    case 'story_reread':
      return { id, type, story: readId(fields, 'story'), at }
  }
}

/** Linha do evento, sem a quebra. Recusa o que não seria lido de volta igual. */
export function formatEvent(event: HistoryEvent): string {
  const parsed = parseEvent(JSON.stringify(event))
  if (parsed === null) throw new VaultFileError('invalid-field', 'type')
  if (!isDeepStrictEqual(parsed, event)) throw new VaultFileError('ambiguous-text')
  return JSON.stringify(parsed)
}

function readRating(fields: Fields): Rating {
  const { rating } = fields
  if (rating === 1 || rating === 2 || rating === 3 || rating === 4) return rating
  throw new VaultFileError('invalid-field', 'rating')
}
