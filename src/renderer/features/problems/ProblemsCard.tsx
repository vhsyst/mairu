import { FolderOpen, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FileProblem } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { useVaultData } from '../vaults/use-vault-data'
import { loadProblems } from './load-problems'
import { countFiles, describeCount, describeFileProblem, LOAD_ERROR, LOCATION_ERROR, REBUILD_ERROR } from './messages'

const FIRST = 20

/** Os arquivos que o app não consegue usar e o botão de refazer o índice (RF-52, RF-53). */
export function ProblemsCard({ focused }: { focused: boolean }) {
  const result = useVaultData(loadProblems)
  const [showAll, setShowAll] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const ready = result.status !== 'loading'

  // Só com a lista na tela: antes, o card ainda é baixo demais para subir até o topo.
  useEffect(() => {
    if (!focused || !ready) return
    title.current?.focus({ preventScroll: true })
    title.current?.closest('section')?.scrollIntoView({ block: 'start' })
  }, [focused, ready])

  const problems = result.status === 'ready' ? result.data : []
  return (
    <Card
      aria-labelledby="problems-title"
      className="animate-rise flex max-w-215 scroll-mt-5 flex-col gap-6 [--order:2]"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="problems-title" ref={title} tabIndex={-1} className="outline-none">
          Arquivos com problema
        </h2>
        {problems.length > 0 && (
          <p className="text-ink-2">
            O app deixa de fora o que não consegue ler e nunca corrige um arquivo sozinho. Depois de corrigir, volte a
            esta janela, e ele sai da lista.
          </p>
        )}
      </div>
      {result.status === 'failed' && <AlertMessage>{LOAD_ERROR}</AlertMessage>}
      <p role="status" className="font-semibold empty:hidden">
        {result.status === 'ready' &&
          (problems.length === 0 ? 'Nenhum problema encontrado.' : describeCount(countFiles(problems)))}
      </p>
      {problems.length > 0 && (
        <ul className="flex flex-col gap-3">
          {(showAll ? problems : problems.slice(0, FIRST)).map((problem) => (
            <ProblemItem key={`${problem.path}:${problem.line ?? ''}`} problem={problem} />
          ))}
        </ul>
      )}
      {!showAll && problems.length > FIRST && (
        <div>
          <Button onClick={() => setShowAll(true)}>Mostrar todos</Button>
        </div>
      )}
      <RebuildIndex />
    </Card>
  )
}

function ProblemItem({ problem }: { problem: FileProblem }) {
  const { path, line, sameId } = problem
  const [failed, setFailed] = useState(false)
  const openLocation = async () => setFailed(!(await window.mairu.problems.openLocation(path)))

  return (
    <li className="flex flex-col gap-3 rounded-note bg-soft p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 basis-70 flex-col gap-1.5">
          <p className="font-semibold break-all">
            {path}
            {line !== undefined && `, linha ${line}`}
          </p>
          <p className="break-words text-ink-2">{describeFileProblem(problem)}</p>
          {sameId.length > 0 && (
            <div className="text-ink-2">
              <p>Mesmo id em:</p>
              <ul className="list-disc pl-5">
                {sameId.map((other) => (
                  <li key={other} className="break-all">
                    {other}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <Button icon={FolderOpen} aria-label={`Abrir local de ${path}`} onClick={() => void openLocation()}>
          Abrir local
        </Button>
      </div>
      <AlertMessage>{failed && LOCATION_ERROR}</AlertMessage>
    </li>
  )
}

function RebuildIndex() {
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'failed'>('idle')
  const rebuild = async () => {
    setStatus('running')
    const done = await window.mairu.problems.rebuildIndex().catch(() => false)
    setStatus(done ? 'done' : 'failed')
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 basis-70 flex-col gap-1.5">
          <h3 className="font-semibold">Índice</h3>
          <p className="text-ink-2">
            Se uma lista ou um vencimento parecer errado, o app pode ler o vault inteiro de novo. Nenhum arquivo dele
            muda.
          </p>
        </div>
        <Button icon={RefreshCw} loading={status === 'running'} onClick={() => void rebuild()}>
          Refazer o índice
        </Button>
      </div>
      <p role="status" className="text-sm font-semibold empty:hidden">
        {status === 'running' && 'Refazendo o índice…'}
        {status === 'done' && 'Índice refeito.'}
      </p>
      <AlertMessage>{status === 'failed' && REBUILD_ERROR}</AlertMessage>
    </div>
  )
}
