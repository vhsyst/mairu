import { useEffect, useRef, useState } from 'react'
import type { FileProblem } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { OpenFolderIcon, RebuildIcon, ShowMoreIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { useVaultData } from '../vaults/use-vault-data'
import { loadProblems } from './load-problems'
import { countFiles, describeFileProblem } from './messages'

const FIRST = 20

/** Os arquivos que o app não consegue usar e o botão de refazer o índice (RF-52, RF-53). */
export function ProblemsCard({ focused }: { focused: boolean }) {
  const t = useTexts()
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
      className="animate-rise flex max-w-215 scroll-mt-5 flex-col gap-5 [--order:2]"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="problems-title" ref={title} tabIndex={-1} className="outline-none">
          {t.problems.title}
        </h2>
        {problems.length > 0 && (
          <p className="text-ink-2">{t.problems.description}</p>
        )}
      </div>
      {result.status === 'failed' && <AlertMessage>{t.problems.loadError}</AlertMessage>}
      <p role="status" className="font-semibold empty:hidden">
        {result.status === 'ready' &&
          (problems.length === 0 ? t.problems.none : t.problems.count(countFiles(problems)))}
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
          <Button icon={ShowMoreIcon} onClick={() => setShowAll(true)}>
            {t.problems.showAll}
          </Button>
        </div>
      )}
      <RebuildIndex />
    </Card>
  )
}

function ProblemItem({ problem }: { problem: FileProblem }) {
  const t = useTexts()
  const { path, line, sameId } = problem
  const [failed, setFailed] = useState(false)
  const openLocation = async () => setFailed(!(await window.mairu.problems.openLocation(path)))

  return (
    <li className="flex flex-col gap-3 rounded-note bg-soft p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 basis-70 flex-col gap-1.5">
          <p className="font-semibold break-all">
            {line === undefined ? path : t.problems.atLine(path, line)}
          </p>
          <p className="break-words text-ink-2">{describeFileProblem(t, problem)}</p>
          {sameId.length > 0 && (
            <div className="text-ink-2">
              <p>{t.problems.sameId}</p>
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
        <Button icon={OpenFolderIcon} aria-label={t.problems.openLocationOf(path)} onClick={() => void openLocation()}>
          {t.problems.openLocation}
        </Button>
      </div>
      <AlertMessage>{failed && t.problems.locationError}</AlertMessage>
    </li>
  )
}

function RebuildIndex() {
  const t = useTexts()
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
          <h3 className="font-semibold">{t.problems.index}</h3>
          <p className="text-ink-2">{t.problems.indexDescription}</p>
        </div>
        <Button icon={RebuildIcon} loading={status === 'running'} onClick={() => void rebuild()}>
          {t.problems.rebuild}
        </Button>
      </div>
      <p role="status" className="text-sm font-semibold empty:hidden">
        {status === 'running' && t.problems.rebuilding}
        {status === 'done' && t.problems.rebuilt}
      </p>
      <AlertMessage>{status === 'failed' && t.problems.rebuildError}</AlertMessage>
    </div>
  )
}
