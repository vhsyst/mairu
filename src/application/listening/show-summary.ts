import { sumMinutes } from '../../domain/listening/listening-session'
import { monthOf, type Period, weekOf } from '../../domain/review/period'
import { countReviewedCards } from '../../domain/review/reviewed-cards'
import type { VaultIndexPort } from '../ports'
import { currentStudyDay } from '../review/current-study-day'
import type { ReviewLimits } from '../review/show-review'

export interface PeriodSummary extends Period {
  minutes: number
  /** Cada card conta uma vez por dia (RN-42). Os excluídos depois também contam. */
  cards: number
}

export interface ListeningSummary {
  /** O dia de estudo atual, a data padrão de uma sessão nova (RN-38). */
  today: string
  week: PeriodSummary
  month: PeriodSummary
}

/** As horas de MAR ao lado dos cards revisados, na semana e no mês atuais (RF-45). */
export function showSummary(deps: {
  index: Pick<VaultIndexPort, 'items' | 'reviewsWithin'>
  reviewLimits: Pick<ReviewLimits, 'dayStart'>
  now: () => Date
}): ListeningSummary {
  const { dayStart } = deps.reviewLimits
  const today = currentStudyDay(deps.now(), dayStart)
  const [week, month] = [weekOf(today), monthOf(today)]
  const sessions = deps.index.items('listening').map(({ value }) => value)
  // A semana pode começar no mês anterior ou terminar no seguinte.
  const reviews = deps.index.reviewsWithin({
    start: week.start < month.start ? week.start : month.start,
    end: week.end > month.end ? week.end : month.end,
  })
  const summarize = (period: Period): PeriodSummary => ({
    ...period,
    minutes: sumMinutes(sessions, period),
    cards: countReviewedCards(reviews, period, dayStart),
  })
  return { today, week: summarize(week), month: summarize(month) }
}
