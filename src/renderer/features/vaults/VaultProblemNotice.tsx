import { CircleAlert } from 'lucide-react'
import { useState } from 'react'
import type { VaultOpenProblem } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { BACKUPS_FOLDER_ERROR, describeProblem } from './messages'

export function VaultProblemNotice({ problem }: { problem: VaultOpenProblem }) {
  const [failed, setFailed] = useState(false)
  // Com o vault fechado, não se chega a Ajustes, e é agora que uma cópia pode fazer falta.
  const openBackups = async () => setFailed(!(await window.mairu.vaults.openBackupsFolder('all')))

  return (
    <section role="alert" className="flex flex-col gap-5 rounded-note border-2 border-ink bg-surface p-5">
      <div>
        <h2 className="flex items-start gap-3 break-words">
          <CircleAlert size={24} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
          Não foi possível abrir “{problem.name}”
        </h2>
        <p>{describeProblem(problem)}</p>
        <p className="text-caption break-all text-ink-2">{problem.path}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => window.mairu.vaults.open(problem.path)}>Tentar de novo</Button>
        <Button onClick={() => void openBackups()}>Abrir pasta das cópias</Button>
        <Button onClick={() => window.mairu.vaults.dismissProblem()}>Fechar aviso</Button>
      </div>
      <AlertMessage>{failed && BACKUPS_FOLDER_ERROR}</AlertMessage>
    </section>
  )
}
