import type { ReviewDeck } from '../../../shared/ipc'
import mascot from '../../assets/mairu-mascote-animada.svg'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CountUp } from '../../components/CountUp'
import { useFocusCount } from '../vaults/use-focus-count'
import { useVaultData } from '../vaults/use-vault-data'
import { DECK_NAMES, LOAD_ERROR } from './messages'

const loadToday = () => window.mairu.review.show('today')

/** O que há para revisar hoje. "Rever hoje" vem primeiro e só existe com cards (RN-28, RN-29). */
export function ReviewEntry({ onStart }: { onStart: (deck: ReviewDeck) => void }) {
  // Com o app aberto de um dia para o outro, novos cards vencem.
  const review = useVaultData(loadToday, useFocusCount())
  const remaining = review.status === 'ready' ? review.data.remaining : null

  if (review.status === 'failed')
    return (
      <div className="lg:col-span-7">
        <AlertMessage>{LOAD_ERROR}</AlertMessage>
      </div>
    )
  return (
    // Os dois blocos entram direto na grade do painel.
    <section aria-label="Revisão" className="contents">
      {remaining && remaining.again > 0 && <AgainEntry cards={remaining.again} onStart={() => onStart('again')} />}
      <TodayEntry cards={remaining?.today ?? null} onStart={() => onStart('today')} />
    </section>
  )
}

function AgainEntry({ cards, onStart }: { cards: number; onStart: () => void }) {
  return (
    <Card className="animate-rise flex flex-wrap items-center justify-between gap-x-5 gap-y-3 lg:col-span-full">
      <h2>{DECK_NAMES.again}</h2>
      <div className="flex items-center gap-5">
        <p className="flex items-center gap-3 text-ink-2">
          <span className="text-stat text-ink tabular-nums">{cards.toLocaleString('pt-BR')}</span>{' '}
          {cards === 1 ? 'card pulado' : 'cards pulados'}
        </p>
        <Button onClick={onStart}>Rever</Button>
      </div>
    </Card>
  )
}

/** O deck do dia é o destaque do painel (RF-01). `null` guarda o lugar enquanto os dados não chegam. */
function TodayEntry({ cards, onStart }: { cards: number | null; onStart: () => void }) {
  return (
    <Card tone="inverse" className="animate-rise @container min-h-85 lg:col-span-7">
      {cards !== null && (
        <>
          <img
            src={mascot}
            alt=""
            className="pointer-events-none absolute right-3 bottom-4 -z-10 h-54 @lg:right-7 @lg:h-76"
          />
          <div className="flex flex-col items-start gap-6 pr-46 @lg:pr-66">
            <h2>{DECK_NAMES.today}</h2>
            {cards > 0 ? (
              <>
                <p className="flex flex-wrap items-end gap-x-4 gap-y-2 leading-snug text-on-inverse-2">
                  <span className="text-number text-on-inverse tabular-nums @lg:text-[5.5rem]">
                    <CountUp value={cards} />
                  </span>{' '}
                  <span className="max-w-28">{cards === 1 ? 'card' : 'cards'} para revisar hoje</span>
                </p>
                <Button variant="inverse" onClick={onStart}>
                  Revisar agora
                </Button>
              </>
            ) : (
              <p className="text-phrase font-semibold">Nada para revisar agora.</p>
            )}
          </div>
        </>
      )}
    </Card>
  )
}
