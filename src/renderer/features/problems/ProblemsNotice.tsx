import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { AlertIcon, InspectIcon } from '../../components/icons'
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
      className="flex flex-wrap items-center justify-between gap-5 rounded-note border-2 border-ink bg-surface p-5 sm:p-7"
    >
      <div className="flex min-w-0 items-start gap-3">
        <AlertIcon size={24} weight="duotone" aria-hidden="true" className="mt-0.5 shrink-0" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 id="problems-notice-title">{t.problems.count(countFiles(result.data))}</h2>
          <p className="text-ink-2">{t.problems.noticeDescription}</p>
        </div>
      </div>
      <Button icon={InspectIcon} onClick={onOpen}>{t.problems.open}</Button>
    </section>
  )
}
