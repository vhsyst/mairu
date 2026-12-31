import type { PeriodSummary } from '../../../shared/ipc'
import { useTexts } from '../../components/language-store'

/** As horas de MAR ao lado dos cards revisados (RN-42). */
export function PeriodStats({ period: { minutes, cards } }: { period: Pick<PeriodSummary, 'minutes' | 'cards'> }) {
  const t = useTexts()
  return (
    <div className="flex flex-wrap gap-x-8 gap-y-4">
      <Stat value={t.listening.duration(minutes)} label={t.listening.ofListening} />
      <Stat value={t.format.number(cards)} label={t.review.reviewedCards(cards)} />
    </div>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <p>
      <span className="mb-1 block text-stat tabular-nums">{value}</span> {label}
    </p>
  )
}
