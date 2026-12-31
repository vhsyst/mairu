import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { ListeningSummary, PeriodSummary, SessionDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { ExternalLink } from '../../components/ExternalLink'
import { EmptyState } from '../../components/EmptyState'
import { IconButton } from '../../components/IconButton'
import { DeleteIcon, EditIcon, ListeningIcon, ShowMoreIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { MarkdownText } from '../../components/MarkdownText'
import { Tag } from '../../components/Tag'
import { useFocusCount } from '../vaults/use-focus-count'
import { useVaultData } from '../vaults/use-vault-data'
import { loadListening } from './load-listening'
import { PeriodStats } from './PeriodStats'
import { SessionForm } from './SessionForm'

/** Anos de sessões desenhados de uma vez deixariam a tela lenta. */
const PAGE = 100

type Action = { type: 'create' } | { type: 'edit' | 'delete'; session: SessionDetails }

/** O resumo da semana e do mês, e todas as sessões (RF-44, RF-45). */
export function ListeningScreen() {
  const t = useTexts()
  const result = useVaultData(loadListening, useFocusCount())
  const data = result.status === 'ready' ? result.data : null
  const [action, setAction] = useState<Action | null>(null)
  const registerRef = useRef<HTMLButtonElement>(null)
  const stop = () => setAction(null)

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 pb-2">
        <h1>{t.listening.title}</h1>
        <Button ref={registerRef} variant="primary" icon={ListeningIcon} disabled={!data} onClick={() => setAction({ type: 'create' })}>
          {t.listening.register}
        </Button>
      </header>
      {result.status === 'failed' && <AlertMessage>{t.listening.loadError}</AlertMessage>}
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
          title={t.listening.deleteTitle}
          description={t.listening.deleteDescription}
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

/** A semana é o destaque da tela (RF-45). */
function Summary({ summary: { week, month } }: { summary: ListeningSummary }) {
  const t = useTexts()
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <PeriodBox id="week-title" title={t.listening.week} period={week} highlighted />
      <PeriodBox id="month-title" title={t.listening.month} period={month} />
    </div>
  )
}

function PeriodBox({
  id,
  title,
  period,
  highlighted = false,
}: {
  id: string
  title: string
  period: PeriodSummary
  highlighted?: boolean
}) {
  const t = useTexts()
  return (
    <Card
      aria-labelledby={id}
      tone={highlighted ? 'inverse' : 'surface'}
      className={`animate-rise flex flex-col gap-5 ${highlighted ? '' : '[--order:1]'}`}
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={id}>{title}</h2>
        <p className={`text-caption ${highlighted ? 'text-on-inverse-2' : 'text-ink-2'}`}>
          {t.listening.period(period.start, period.end)}
        </p>
      </div>
      <PeriodStats period={period} />
    </Card>
  )
}

function SessionList({ sessions, onAction }: { sessions: SessionDetails[]; onAction: (action: Action) => void }) {
  const t = useTexts()
  const [limit, setLimit] = useState(PAGE)
  if (sessions.length === 0) return (
      <EmptyState title={t.listening.empty}>{t.listening.emptyDescription}</EmptyState>
    )
  return (
    <>
      <Card aria-labelledby="sessions-title" className="animate-rise flex flex-col gap-5 [--order:2]">
        <h2 id="sessions-title">{t.listening.sessions}</h2>
        <ol aria-label={t.listening.sessionList} className="-m-3 flex flex-col gap-2 sm:-mx-4">
          {sessions.slice(0, limit).map((session, index) => (
            <SessionItem key={session.id} session={session} position={index + 1} onAction={onAction} />
          ))}
        </ol>
      </Card>
      {sessions.length > limit && (
        <div className="text-center">
          <Button icon={ShowMoreIcon} onClick={() => setLimit(limit + PAGE)}>
            {t.common.showMore(t.listening.count(sessions.length - limit))}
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
  const t = useTexts()
  const { title, link, date, minutes, comprehension, notes } = session
  return (
    <li className="flex items-start gap-3 rounded-tile px-3 py-3 transition-colors duration-200 hover:bg-canvas sm:gap-5 sm:px-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {title && <p className="text-lg leading-snug font-semibold break-words">{title}</p>}
        {link && (
          <p className="break-all">
            <ExternalLink href={link}>{link}</ExternalLink>
          </p>
        )}
        <p className="text-caption text-ink-2">
          {t.format.day(date)} · {t.listening.duration(minutes)} · <Tag>{t.listening.comprehensionOf(comprehension)}</Tag>
        </p>
        {notes && <MarkdownText>{notes}</MarkdownText>}
      </div>
      <div className="flex shrink-0 gap-1">
        <IconButton
          icon={EditIcon}
          label={t.listening.editAt(position)}
          tone="quiet"
          onClick={() => onAction({ type: 'edit', session })}
        />
        <IconButton
          icon={DeleteIcon}
          label={t.listening.deleteAt(position)}
          tone="quiet"
          onClick={() => onAction({ type: 'delete', session })}
        />
      </div>
    </li>
  )
}
