import type { CSSProperties } from 'react'
import { formatMinutes } from './messages'
import type { DayMinutes } from './week'

const NAMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

/** Os minutos de cada dia da semana. O valor de hoje fica à vista, e o dos outros dias aparece com o mouse. */
export function WeekChart({ days, today }: { days: DayMinutes[]; today: string }) {
  const highest = Math.max(1, ...days.map(({ minutes }) => minutes))
  return (
    <ol aria-label="MAR por dia" className="grid h-43 grid-cols-7 gap-1.5 sm:gap-3">
      {days.map(({ day, minutes }, index) => {
        const isToday = day === today
        const label = isToday && minutes > 0 ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        return (
          <li
            key={day}
            aria-current={isToday ? 'date' : undefined}
            className={`group relative flex min-w-0 flex-col items-center gap-2 text-caption hover:z-1 ${isToday ? 'font-semibold' : 'text-ink-2'}`}
          >
            <span className="flex min-h-0 w-full flex-1 flex-col items-center justify-end gap-2">
              <span
                className={`shrink-0 rounded-full bg-accent px-2.5 py-0.75 text-xs font-semibold whitespace-nowrap text-on-accent transition-opacity duration-200 ${label}`}
              >
                {formatMinutes(minutes)}
              </span>
              {/* Os 32 px são do valor, acima da barra. */}
              <span
                aria-hidden="true"
                style={{ '--share': minutes / highest, animationDelay: `${200 + index * 45}ms` } as CSSProperties}
                className={`animate-grow h-[calc((100%-32px)*var(--share))] min-h-1.5 w-full max-w-9 shrink-0 origin-bottom rounded-bar transition-colors duration-200 group-hover:bg-accent ${isToday ? 'bg-accent' : 'bg-bar'}`}
              />
            </span>
            {NAMES[index]}
          </li>
        )
      })}
    </ol>
  )
}
