import { isDeepStrictEqual } from 'node:util'
import type { HistoryEvent, Rating } from '../../domain/history/history-event'
import { type Fields, readDateTime, readId } from './fields'
import { parseJson } from './json'
import { VaultFileError } from './vault-file-error'

export function parseEvent(line: string): HistoryEvent {
  const fields = parseJson(line)
  const id = readId(fields, 'id')
  const at = readDateTime(fields, 'at')
  const type = fields['type'] as HistoryEvent['type']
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
    default:
      throw new VaultFileError('invalid-field', 'type')
  }
}

/** Linha do evento, sem a quebra. Recusa o que não seria lido de volta igual. */
export function formatEvent(event: HistoryEvent): string {
  const parsed = parseEvent(JSON.stringify(event))
  if (!isDeepStrictEqual(parsed, event)) throw new VaultFileError('ambiguous-text')
  return JSON.stringify(parsed)
}

function readRating(fields: Fields): Rating {
  const { rating } = fields
  if (rating === 1 || rating === 2 || rating === 3 || rating === 4) return rating
  throw new VaultFileError('invalid-field', 'rating')
}
