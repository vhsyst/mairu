import {
  type Backup,
  type BackupMoment,
  type BackupPlan,
  backupsToRemove,
  latestBackup,
  planBackup,
} from '../../domain/backups/backup'
import { formatDateTime } from '../../domain/vaults/date-time'
import type { BackupProgress, BackupsPort } from '../ports'

export interface BackupInput {
  now: Date
  /** A versão do app. */
  version: string
  dayStart: string
}

/** Se falta copiar, e quando foi a última cópia, em `Backup.at`. */
export async function checkBackup(
  backups: Pick<BackupsPort, 'list'>,
  input: BackupInput,
): Promise<{ plan: BackupPlan; lastAt: string | null }> {
  const existing = await backups.list()
  return { plan: planBackup(existing, momentOf(input)), lastAt: latestBackup(existing)?.at ?? null }
}

/**
 * Copia os textos e o histórico, se ainda faltar a cópia de hoje ou a desta versão (RF-40, RN-87).
 * Devolve a data da mais recente. Se a cópia falhar, lança o erro e não apaga nenhuma das anteriores.
 * `onCopied` avisa que o vault já pode ser lido, bem antes de a cópia estar garantida no disco.
 */
export async function backUpVault(
  backups: BackupsPort,
  input: BackupInput,
  { onProgress, onCopied }: { onProgress?: (progress: BackupProgress) => void; onCopied?: () => void } = {},
): Promise<string> {
  const now = momentOf(input)
  const existing = await backups.list()
  const latest = latestBackup(existing)
  if (latest && planBackup(existing, now) === 'none') return latest.at

  const created: Backup = { at: now.at, version: now.version }
  await backups.copy(created, onProgress)
  onCopied?.()
  await backups.complete(created)
  try {
    for (const old of backupsToRemove([...existing, created], created)) await backups.remove(old)
  } catch {
    // A cópia de hoje está feita. A que sobrou sai na próxima vez.
  }
  return created.at
}

function momentOf({ now, version, dayStart }: BackupInput): BackupMoment {
  return { at: formatDateTime(now, -now.getTimezoneOffset()).slice(0, 19), version, dayStart }
}
