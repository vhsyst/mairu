import { DefaultScheduler } from 'ts-fsrs'
import type { Rating, ReviewEvent } from '../history/history-event'
import { formatDateTime } from '../vaults/date-time'
import type { ReviewSettings } from '../vaults/vault'
import { nextDay, offsetOf, startOfStudyDay, studyDayOf } from './study-day'

/** Tudo aqui é calculado do histórico. Pode ir para o índice, mas nunca para um arquivo do vault. */
export interface Schedule {
  /** ISO 8601, no fuso da última revisão. Compare como instante, nunca como texto. */
  dueAt: string
  /** Dia de estudo em que o card vence. */
  dueDay: string
  /** Dia de estudo em que o card deixou de ser novo. */
  firstReviewDay: string
  lastReviewAt: string
  lastRating: Rating
}

export interface ReviewScheduler {
  /** Recebe as revisões de um só card, na ordem de `mergeHistory`. `null` se o card é novo. */
  scheduleOf(reviews: readonly ReviewEvent[]): Schedule | null
}

/** Prepare uma vez e use para todos os cards do vault. */
export async function createScheduler(settings: ReviewSettings): Promise<ReviewScheduler> {
  const { dayStart, fsrs, retention, weights } = settings
  const scheduler = await DefaultScheduler({
    version: fsrs,
    desiredRetention: retention,
    learningSteps: ['10m'],
    relearningSteps: ['10m'],
    // Sem variação aleatória, para duas máquinas chegarem ao mesmo resultado (RN-50).
    enableFuzz: false,
    ...(weights && { weights }),
  })

  return {
    scheduleOf(reviews) {
      const first = reviews[0]
      const last = reviews.at(-1)
      if (!first || !last) return null

      let card = scheduler.newCard({ now: new Date(first.at) })
      // RN-16: as notas de 1 a 4 são as mesmas do FSRS, de Again a Easy.
      for (const { at, rating } of reviews) {
        card = scheduler.review({ card, grade: rating, now: new Date(at) }).card
      }

      // RN-27: o FSRS pode mandar rever em minutos, mas o card só volta no próximo dia de estudo.
      const offset = offsetOf(last.at)
      const earliest = startOfStudyDay(nextDay(studyDayOf(last.at, dayStart)), dayStart, offset)
      const dueAt = formatDateTime(card.dueAt > earliest ? card.dueAt : earliest, offset)
      return {
        dueAt,
        dueDay: studyDayOf(dueAt, dayStart),
        firstReviewDay: studyDayOf(first.at, dayStart),
        lastReviewAt: last.at,
        lastRating: last.rating,
      }
    },
  }
}
