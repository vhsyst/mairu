import type { ListeningSummary, SessionDetails } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { ListeningIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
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
  const t = useTexts()
  return (
    <Card
      aria-labelledby={data ? 'listening-entry-title' : undefined}
      className="animate-rise flex min-h-60 flex-col gap-5 [--order:2] lg:col-span-full"
    >
      {data && (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <h2 id="listening-entry-title">{t.listening.title}</h2>
              <p className="text-ink-2">{t.listening.week}</p>
            </div>
            <Button icon={ListeningIcon} onClick={onOpen}>
              {t.listening.open}
            </Button>
          </div>
          <div className="grid gap-5 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end lg:gap-10">
            <PeriodStats period={data.summary.week} />
            <WeekChart days={minutesByDay(data.summary.week.start, data.sessions)} today={data.summary.today} />
          </div>
        </>
      )}
    </Card>
  )
}
