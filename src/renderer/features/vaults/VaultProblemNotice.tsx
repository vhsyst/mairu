import { CircleAlert } from 'lucide-react'
import type { VaultOpenProblem } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { describeProblem } from './messages'

export function VaultProblemNotice({ problem }: { problem: VaultOpenProblem }) {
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
        <Button onClick={() => window.mairu.vaults.dismissProblem()}>Fechar aviso</Button>
      </div>
    </section>
  )
}
