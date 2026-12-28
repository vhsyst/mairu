import { studyDayOf } from '../../domain/review/study-day'
import { formatDateTime } from '../../domain/vaults/date-time'

/** "Hoje", no fuso desta máquina. */
export function currentStudyDay(now: Date, dayStart: string): string {
  return studyDayOf(formatDateTime(now, -now.getTimezoneOffset()), dayStart)
}
