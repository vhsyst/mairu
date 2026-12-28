import type { PeriodSummary } from '../../../shared/ipc'
import { formatMinutes } from './messages'

/** As horas de MAR ao lado dos cards revisados (RN-42). */
export function PeriodStats({ period: { minutes, cards } }: { period: Pick<PeriodSummary, 'minutes' | 'cards'> }) {
  return (
    <div className="flex flex-wrap gap-x-8 gap-y-4">
      <Stat value={formatMinutes(minutes)} label="de MAR" />
      <Stat value={cards.toLocaleString('pt-BR')} label={cards === 1 ? 'card revisado' : 'cards revisados'} />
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
