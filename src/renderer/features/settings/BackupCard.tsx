import { useState } from 'react'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { OpenFolderIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { useVaults } from '../vaults/vaults-store'
import { BackupAlert } from './BackupAlert'

/** As cópias do vault aberto (RF-40, RN-87). */
export function BackupCard() {
  const t = useTexts()
  const lastAt = useVaults(({ state }) => state?.backup?.lastAt ?? null)
  const failure = useVaults(({ state }) => state?.backup?.failure ?? null)
  const [failed, setFailed] = useState(false)
  const openFolder = async () => setFailed(!(await window.mairu.vaults.openBackupsFolder('current')))

  return (
    <Card aria-labelledby="backup-title" className="animate-rise flex max-w-215 flex-col gap-5 [--order:1]">
      <div className="flex flex-col gap-1.5">
        <h2 id="backup-title">{t.backups.title}</h2>
        <p className="text-ink-2">
          {t.backups.description}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p>
          <span className="block text-caption text-ink-2">{t.backups.last}</span>
          <span className="font-semibold tabular-nums">
            {lastAt ? t.format.dateTime(new Date(lastAt)) : failure === null ? t.backups.first : t.backups.none}
          </span>
        </p>
        <Button icon={OpenFolderIcon} onClick={() => void openFolder()}>
          {t.backups.openFolder}
        </Button>
      </div>
      <BackupAlert />
      <AlertMessage>{failed && t.backups.openFolderError}</AlertMessage>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">{t.backups.restoreTitle}</h3>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-ink-2">
          {t.backups.restoreSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
    </Card>
  )
}
