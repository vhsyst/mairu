import type { ReviewDeck } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CountUp } from '../../components/CountUp'
import { ReviewIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { useFocusCount } from '../vaults/use-focus-count'
import { useVaultData } from '../vaults/use-vault-data'
import { BESIDE_PILE, CardPile } from './CardPile'

const loadToday = () => window.mairu.review.show('today')

/** O que há para revisar hoje. "Rever hoje" vem primeiro e só existe com cards (RN-28, RN-29). */
export function ReviewEntry({ onStart }: { onStart: (deck: ReviewDeck) => void }) {
  const t = useTexts()
  // Com o app aberto de um dia para o outro, novos cards vencem.
  const review = useVaultData(loadToday, useFocusCount())
  const remaining = review.status === 'ready' ? review.data.remaining : null

  if (review.status === 'failed')
    return (
      <div className="lg:col-span-7">
        <AlertMessage>{t.review.loadError}</AlertMessage>
      </div>
    )
  return (
    // Os dois blocos entram direto na grade do painel.
    <section aria-label={t.review.label} className="contents">
      {remaining && remaining.again > 0 && <AgainEntry cards={remaining.again} onStart={() => onStart('again')} />}
      <TodayEntry cards={remaining?.today ?? null} onStart={() => onStart('today')} />
    </section>
  )
}

function AgainEntry({ cards, onStart }: { cards: number; onStart: () => void }) {
  const t = useTexts()
  return (
    <Card className="animate-rise flex flex-wrap items-center justify-between gap-x-5 gap-y-3 lg:col-span-full">
      <h2>{t.review.decks.again}</h2>
      <div className="flex items-center gap-5">
        <p className="flex items-center gap-3 text-ink-2">
          <span className="text-stat text-ink tabular-nums">{t.format.number(cards)}</span>{' '}
          {t.review.skipped(cards)}
        </p>
        <Button icon={ReviewIcon} onClick={onStart}>
          {t.review.startSkipped}
        </Button>
      </div>
    </Card>
  )
}

/** O deck do dia é o destaque do painel (RF-01). `null` guarda o lugar enquanto os dados não chegam. */
function TodayEntry({ cards, onStart }: { cards: number | null; onStart: () => void }) {
  const t = useTexts()
  return (
    <Card tone="inverse" className="group/deck animate-rise @container min-h-85 lg:col-span-7">
      {cards !== null && (
        <>
          {cards > 0 && <CardPile />}
          <div className={`flex flex-col items-start gap-5 ${cards > 0 ? BESIDE_PILE : ''}`}>
            <h2>{t.review.decks.today}</h2>
            {cards > 0 ? (
              <>
                <p className="flex flex-wrap items-end gap-x-4 gap-y-2 leading-snug text-on-inverse-2">
                  <span className="text-number text-on-inverse tabular-nums @lg:text-[5.5rem]">
                    <CountUp value={cards} />
                  </span>{' '}
                  <span className="max-w-28">{t.review.dueToday(cards)}</span>
                </p>
                <Button variant="inverse" onClick={onStart}>
                  {t.review.start}
                </Button>
              </>
            ) : (
              <p className="text-phrase font-semibold">{t.review.nothing}</p>
            )}
          </div>
        </>
      )}
    </Card>
  )
}
