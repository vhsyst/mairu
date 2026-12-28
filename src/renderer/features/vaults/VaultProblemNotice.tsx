import type { VaultOpenProblem } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { describeProblem } from './messages'

export function VaultProblemNotice({ problem }: { problem: VaultOpenProblem }) {
  return (
    <section role="alert" className="flex flex-col gap-3 rounded border border-red-800 bg-red-50 p-4">
      <div>
        <h2 className="font-semibold">Não foi possível abrir “{problem.name}”</h2>
        <p>{describeProblem(problem)}</p>
        <p className="text-sm break-all text-stone-600">{problem.path}</p>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => window.mairu.vaults.open(problem.path)}>Tentar de novo</Button>
        <Button onClick={() => window.mairu.vaults.dismissProblem()}>Fechar aviso</Button>
      </div>
    </section>
  )
}
