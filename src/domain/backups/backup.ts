import { studyDayOf } from '../review/study-day'

/** Quantas cópias ficam guardadas de cada vault (RN-87). */
export const MAX_BACKUPS = 7

/** Uma cópia completa dos textos e do histórico de um vault. */
export interface Backup {
  /** Data e hora no relógio desta máquina, sem fuso, como `2026-12-31T08:15:30`. */
  at: string
  /** A versão do app que fez a cópia. */
  version: string
}

/** O momento atual, a versão do app e a hora em que o dia de estudo vira. `at` é como em `Backup`. */
export interface BackupMoment extends Backup {
  dayStart: string
}

/**
 * Quando copiar (RN-87). `before-opening`: a última cópia é de outra versão, ou não há nenhuma, e esta
 * versão ainda não leu o vault. `after-opening`: só falta a cópia do dia de estudo.
 */
export type BackupPlan = 'none' | 'before-opening' | 'after-opening'

export function planBackup(backups: readonly Backup[], now: BackupMoment): BackupPlan {
  const today = dayOf(now, now.dayStart)
  // Todas, e não só a última: com o relógio adiantado, uma cópia "do futuro" seria a última para sempre.
  if (backups.some((backup) => backup.version === now.version && dayOf(backup, now.dayStart) === today)) return 'none'
  return latestBackup(backups)?.version === now.version ? 'after-opening' : 'before-opening'
}

export function latestBackup(backups: readonly Backup[]): Backup | null {
  return newestFirst(backups)[0] ?? null
}

/** As que passam do limite, das mais antigas. `created`, a recém-feita, sempre fica. */
export function backupsToRemove(backups: readonly Backup[], created: Backup): Backup[] {
  const others = backups.filter(({ at, version }) => at !== created.at || version !== created.version)
  return newestFirst(others).slice(MAX_BACKUPS - 1)
}

const newestFirst = (backups: readonly Backup[]) =>
  [...backups].sort((a, b) => (a.at === b.at ? 0 : a.at < b.at ? 1 : -1))

/** Sem fuso, as datas se comparam como se fossem todas do mesmo. */
const dayOf = ({ at }: Backup, dayStart: string) => studyDayOf(`${at}Z`, dayStart)
