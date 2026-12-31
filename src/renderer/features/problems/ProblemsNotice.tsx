import { CircleAlert } from 'lucide-react'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { useTexts } from '../../components/language-store'
import { useVaultData } from '../vaults/use-vault-data'
import { loadProblems } from './load-problems'
import { countFiles } from './messages'

/** O aviso do painel. Não aparece quando está tudo certo (RN-52). */
export function ProblemsNotice({ onOpen }: { onOpen: () => void }) {
  const t = useTexts()
  const result = useVaultData(loadProblems)
  if (result.status === 'failed') return <AlertMessage>{t.problems.loadError}</AlertMessage>
  if (result.status !== 'ready' || result.data.length === 0) return null

  return (
    <section
      aria-labelledby="problems-notice-title"
      className="flex flex-wrap items-center justify-between gap-4 rounded-note border-2 border-ink bg-surface p-5"
    >
      <div className="flex min-w-0 items-start gap-3">
        <CircleAlert size={24} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
        <div className="min-w-0">
          <h2 id="problems-notice-title">{t.problems.count(countFiles(result.data))}</h2>
          <p className="text-ink-2">{t.problems.noticeDescription}</p>
        </div>
      </div>
      <Button onClick={onOpen}>{t.problems.open}</Button>
    </section>
  )
}
