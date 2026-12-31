import { CircleAlert } from 'lucide-react'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { useVaultData } from '../vaults/use-vault-data'
import { loadProblems } from './load-problems'
import { countFiles, describeCount, LOAD_ERROR } from './messages'

/** O aviso do painel. Não aparece quando está tudo certo (RN-52). */
export function ProblemsNotice({ onOpen }: { onOpen: () => void }) {
  const result = useVaultData(loadProblems)
  if (result.status === 'failed') return <AlertMessage>{LOAD_ERROR}</AlertMessage>
  if (result.status !== 'ready' || result.data.length === 0) return null

  return (
    <section
      aria-labelledby="problems-notice-title"
      className="flex flex-wrap items-center justify-between gap-4 rounded-note border-2 border-ink bg-surface p-5"
    >
      <div className="flex min-w-0 items-start gap-3">
        <CircleAlert size={24} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
        <div className="min-w-0">
          <h2 id="problems-notice-title">{describeCount(countFiles(result.data))}</h2>
          <p className="text-ink-2">O resto do vault funciona normalmente.</p>
        </div>
      </div>
      <Button onClick={onOpen}>Ver problemas</Button>
    </section>
  )
}
