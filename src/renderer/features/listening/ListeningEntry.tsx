import type { ListeningSummary, SessionDetails } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { PeriodStats } from './PeriodStats'
import { minutesByDay } from './week'
import { WeekChart } from './WeekChart'

/** A semana de MAR, no painel (RF-45). Enquanto os dados não chegam, só guarda o lugar. */
export function ListeningEntry({
  data,
  onOpen,
}: {
  data: { summary: ListeningSummary; sessions: SessionDetails[] } | null
  onOpen: () => void
}) {
  return (
    <Card
      aria-labelledby={data ? 'listening-entry-title' : undefined}
      className="animate-rise flex min-h-85 flex-col gap-5 [--order:1] lg:col-span-5"
    >
      {data && (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="listening-entry-title">MAR</h2>
              <p className="text-ink-2">Esta semana</p>
            </div>
            <Button onClick={onOpen}>Ver sessões</Button>
          </div>
          <PeriodStats period={data.summary.week} />
          <div className="mt-auto">
            <WeekChart days={minutesByDay(data.summary.week.start, data.sessions)} today={data.summary.today} />
          </div>
        </>
      )}
    </Card>
  )
}
