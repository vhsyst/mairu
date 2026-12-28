import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { ListeningSummary, PeriodSummary, SessionDetails } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { ExternalLink } from '../../components/ExternalLink'
import { MarkdownText } from '../../components/MarkdownText'
import { useFocusCount } from '../vaults/use-focus-count'
import { useVaultData } from '../vaults/use-vault-data'
import { countReviewed, countSessions, formatDay, formatMinutes, LOAD_ERROR } from './messages'
import { SessionForm } from './SessionForm'

/** Anos de sessões desenhados de uma vez deixariam a tela lenta. */
const PAGE = 100

type Action = { type: 'create' } | { type: 'edit' | 'delete'; session: SessionDetails }

const load = async () => {
  const [summary, sessions] = await Promise.all([
    window.mairu.listening.showSummary(),
    window.mairu.listening.list(),
  ])
  return summary && { summary, sessions }
}

/** O resumo da semana e do mês, e todas as sessões (RF-44, RF-45). */
export function ListeningScreen({ onClose }: { onClose: () => void }) {
  const result = useVaultData(load, useFocusCount())
  const data = result.status === 'ready' ? result.data : null
  const [action, setAction] = useState<Action | null>(null)
  const registerRef = useRef<HTMLButtonElement>(null)
  const stop = () => setAction(null)

  return (
    <>
      <div>
        <Button onClick={onClose}>← Painel</Button>
      </div>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">MAR</h1>
        <Button ref={registerRef} variant="primary" disabled={!data} onClick={() => setAction({ type: 'create' })}>
          Registrar sessão de MAR
        </Button>
      </header>
      {result.status === 'failed' && <p role="alert">{LOAD_ERROR}</p>}
      {data && (
        <>
          <Summary summary={data.summary} />
          <SessionList sessions={data.sessions} onAction={setAction} />
        </>
      )}

      {(action?.type === 'create' || action?.type === 'edit') && data && (
        <SessionForm
          session={action.type === 'edit' ? action.session : null}
          today={data.summary.today}
          onClose={stop}
        />
      )}
      {action?.type === 'delete' && (
        <DeleteConfirmation
          title="Excluir esta sessão?"
          description="Ela sai do resumo e vai para a lixeira do sistema."
          onConfirm={() => window.mairu.listening.delete(action.session.id, action.session.revision)}
          onDeleted={() => {
            // Com o diálogo ainda aberto, o botão não aceitaria o foco.
            flushSync(stop)
            // O botão que tinha o foco sai da tela com a sessão.
            registerRef.current?.focus()
          }}
          onCancel={stop}
        />
      )}
    </>
  )
}

function Summary({ summary: { week, month } }: { summary: ListeningSummary }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <PeriodBox id="week-title" title="Esta semana" period={week} />
      <PeriodBox id="month-title" title="Este mês" period={month} />
    </div>
  )
}

function PeriodBox({ id, title, period }: { id: string; title: string; period: PeriodSummary }) {
  return (
    <section aria-labelledby={id} className="rounded border border-stone-300 bg-white p-4">
      <h2 id={id} className="font-medium">
        {title}
      </h2>
      <p className="text-sm text-stone-600">
        {formatDay(period.start)} a {formatDay(period.end)}
      </p>
      <p className="mt-2 text-2xl font-semibold">{formatMinutes(period.minutes)}</p>
      <p className="text-stone-600">{countReviewed(period.cards)}</p>
    </section>
  )
}

function SessionList({ sessions, onAction }: { sessions: SessionDetails[]; onAction: (action: Action) => void }) {
  const [limit, setLimit] = useState(PAGE)
  if (sessions.length === 0) return <p className="text-stone-600">Nenhuma sessão registrada ainda.</p>
  return (
    <>
      <ol aria-label="Sessões de MAR" className="flex flex-col gap-3">
        {sessions.slice(0, limit).map((session, index) => (
          <SessionItem key={session.id} session={session} position={index + 1} onAction={onAction} />
        ))}
      </ol>
      {sessions.length > limit && (
        <div>
          <Button onClick={() => setLimit(limit + PAGE)}>
            Mostrar mais ({countSessions(sessions.length - limit)})
          </Button>
        </div>
      )}
    </>
  )
}

function SessionItem({
  session,
  position,
  onAction,
}: {
  session: SessionDetails
  position: number
  onAction: (action: Action) => void
}) {
  const { title, link, date, minutes, comprehension, notes } = session
  return (
    <li className="flex flex-col gap-2 rounded border border-stone-300 bg-white p-4">
      {title && <p className="font-medium break-words">{title}</p>}
      {link && (
        <p className="min-w-0 break-all">
          <ExternalLink href={link}>{link}</ExternalLink>
        </p>
      )}
      <p className="text-sm text-stone-600">
        {formatDay(date)} · {formatMinutes(minutes)} · Compreensão {comprehension} de 5
      </p>
      {notes && <MarkdownText>{notes}</MarkdownText>}
      <div className="ml-auto flex gap-2">
        <Button onClick={() => onAction({ type: 'edit', session })} aria-label={`Editar sessão ${position}`}>
          Editar
        </Button>
        <Button onClick={() => onAction({ type: 'delete', session })} aria-label={`Excluir sessão ${position}`}>
          Excluir
        </Button>
      </div>
    </li>
  )
}
