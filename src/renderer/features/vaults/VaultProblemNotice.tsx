import { useState } from 'react'
import type { VaultOpenProblem } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { AlertIcon, CloseIcon, OpenFolderIcon, RetryIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'

export function VaultProblemNotice({ problem }: { problem: VaultOpenProblem }) {
  const t = useTexts()
  const [failed, setFailed] = useState(false)
  // Com o vault fechado, não se chega a Ajustes, e é agora que uma cópia pode fazer falta.
  const openBackups = async () => setFailed(!(await window.mairu.vaults.openBackupsFolder('all')))

  return (
    <section role="alert" className="flex flex-col gap-5 rounded-note border-2 border-ink bg-surface p-5 sm:p-7">
      <div className="flex flex-col gap-1.5">
        <h2 className="flex items-start gap-3 break-words">
          <AlertIcon size={24} weight="duotone" aria-hidden="true" className="mt-0.5 shrink-0" />
          {t.vaults.openFailed(problem.name)}
        </h2>
        <p>{t.vaults.problems[problem.reason](problem.detail)}</p>
        <p className="text-caption break-all text-ink-2">{problem.path}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button icon={RetryIcon} onClick={() => window.mairu.vaults.open(problem.path)}>
          {t.vaults.tryAgain}
        </Button>
        <Button icon={OpenFolderIcon} onClick={() => void openBackups()}>
          {t.backups.openFolder}
        </Button>
        <Button icon={CloseIcon} onClick={() => window.mairu.vaults.dismissProblem()}>
          {t.vaults.dismissProblem}
        </Button>
      </div>
      <AlertMessage>{failed && t.backups.openFolderError}</AlertMessage>
    </section>
  )
}
