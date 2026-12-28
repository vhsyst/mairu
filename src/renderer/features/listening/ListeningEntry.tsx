import { useState } from 'react'
import { Button } from '../../components/Button'
import { useFocusCount } from '../vaults/use-focus-count'
import { useVaultData } from '../vaults/use-vault-data'
import { countReviewed, formatMinutes, LOAD_ERROR } from './messages'
import { SessionForm } from './SessionForm'

const loadSummary = () => window.mairu.listening.showSummary()

/** O resumo da semana e o registro, sem sair da tela inicial (RF-43, RNF-14). */
export function ListeningEntry({ onOpen }: { onOpen: () => void }) {
  const result = useVaultData(loadSummary, useFocusCount())
  const [registering, setRegistering] = useState(false)

  if (result.status === 'failed') return <p role="alert">{LOAD_ERROR}</p>
  if (result.status === 'loading' || !result.data) return null
  const { today, week } = result.data
  return (
    <section
      aria-labelledby="listening-entry-title"
      className="flex flex-wrap items-center justify-between gap-3 rounded border border-stone-300 bg-white p-4"
    >
      <div>
        <h2 id="listening-entry-title" className="text-xl font-semibold">
          MAR
        </h2>
        <p className="text-stone-600">
          Esta semana: {formatMinutes(week.minutes)} e {countReviewed(week.cards)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onOpen}>Ver sessões</Button>
        <Button variant="primary" onClick={() => setRegistering(true)}>
          Registrar sessão de MAR
        </Button>
      </div>
      {registering && <SessionForm session={null} today={today} onClose={() => setRegistering(false)} />}
    </section>
  )
}
