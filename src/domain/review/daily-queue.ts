import type { Schedule } from './schedule'

export interface QueueCard {
  id: string
  /** ISO 8601 com fuso, como está no arquivo. */
  created: string
  /** `null` se o card é novo. */
  schedule: Schedule | null
}

/** As filas do dia. Um card está em no máximo uma delas. */
export interface DailyQueue<T extends QueueCard> {
  /** "Rever hoje", que aparece primeiro (RN-29). Vazia, o deck não existe (RN-28). */
  reviewAgain: T[]
  /** Deck do dia: revisões vencidas ou que vencem hoje. */
  due: T[]
  /** Deck do dia, depois das revisões: cards novos, até o limite diário. */
  new: T[]
}

/** Recebe todos os cards do vault, porque os já respondidos hoje contam no limite de novos (RN-20). */
export function buildDailyQueue<T extends QueueCard>(
  cards: Iterable<T>,
  { today, newPerDay }: { today: string; newPerDay: number },
): DailyQueue<T> {
  const reviewAgain: Sortable<T>[] = []
  const due: Sortable<T>[] = []
  const unseen: Sortable<T>[] = []
  let startedToday = 0

  for (const card of cards) {
    const { schedule } = card
    if (!schedule) {
      unseen.push({ card, instant: Date.parse(card.created) })
      continue
    }
    if (schedule.firstReviewDay === today) startedToday++
    // RN-24, RN-25: só a última resposta decide, e a pendência não expira com o dia (RN-29).
    if (schedule.lastRating === 1) reviewAgain.push({ card, instant: Date.parse(schedule.lastReviewAt) })
    else if (schedule.dueDay <= today) due.push({ card, instant: Date.parse(schedule.dueAt) })
  }

  return {
    reviewAgain: oldestFirst(reviewAgain),
    due: oldestFirst(due),
    new: oldestFirst(unseen).slice(0, Math.max(0, newPerDay - startedToday)),
  }
}

interface Sortable<T> {
  card: T
  instant: number
}

function oldestFirst<T extends QueueCard>(items: Sortable<T>[]): T[] {
  return items
    .sort((a, b) => a.instant - b.instant || (a.card.id < b.card.id ? -1 : 1))
    .map(({ card }) => card)
}
