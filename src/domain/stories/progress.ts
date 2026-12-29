import type { StoryHistoryEvent } from '../history/history-event'
import { addDays, studyDayOf } from '../review/study-day'
import type { StoryPart } from './story'

/** Não iniciada, em andamento ou concluída (RN-02). */
export type StoryStatus = 'new' | 'reading' | 'finished'

export interface StoryProgress {
  status: StoryStatus
  /** Na ordem das partes: se cada uma está lida. */
  read: boolean[]
  /** Posição da primeira parte não lida. `null` se todas estão lidas. */
  currentPart: number | null
  /** Quando foi concluída, da primeira vez à última. Uma conclusão reaberta não conta. */
  finishedAt: string[]
  /** O último evento da história. `null` se não há nenhum. */
  lastStudiedAt: string | null
}

/** Dias até a releitura, após a primeira, a segunda e as demais conclusões (RN-08). */
const REREAD_DAYS = [7, 30, 90]

/** `events` são só os desta história, na ordem de `mergeHistory`. */
export function progressOf(
  parts: readonly Pick<StoryPart, 'id'>[],
  events: readonly StoryHistoryEvent[],
): StoryProgress {
  let status: StoryStatus = 'new'
  const readParts = new Set<string>()
  const finishedAt: string[] = []
  for (const event of events) {
    switch (event.type) {
      case 'part_read':
        readParts.add(event.part)
        // Marcar uma parte de uma história concluída não a reabre: só você faz isso (RN-05).
        if (status === 'new') status = 'reading'
        break
      case 'part_unread':
        readParts.delete(event.part)
        break
      case 'story_started':
        // Pode chegar atrasado de outra máquina, depois de a história ter sido concluída.
        if (status === 'new') status = 'reading'
        break
      case 'story_finished':
        // Concluir nas duas máquinas antes de sincronizar é uma conclusão só.
        if (status !== 'finished') finishedAt.push(event.at)
        status = 'finished'
        break
      case 'story_reopened':
        if (status === 'finished') finishedAt.pop()
        status = 'reading'
        break
      case 'story_reread':
        readParts.clear()
        status = 'reading'
        break
    }
  }

  const read = parts.map(({ id }) => id !== null && readParts.has(id))
  const firstUnread = read.indexOf(false)
  return {
    status,
    read,
    currentPart: firstUnread === -1 ? null : firstUnread,
    finishedAt,
    lastStudiedAt: events.at(-1)?.at ?? null,
  }
}

/** Dia de estudo em que a releitura vence. `null` se a história não está concluída (RN-08). */
export function rereadDayOf({ status, finishedAt }: StoryProgress, dayStart: string): string | null {
  const last = finishedAt.at(-1)
  if (status !== 'finished' || last === undefined) return null
  const days = REREAD_DAYS[Math.min(finishedAt.length, REREAD_DAYS.length) - 1]!
  return addDays(studyDayOf(last, dayStart), days)
}
