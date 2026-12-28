import type { ReviewDeck } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { countCards } from '../decks/messages'
import { useFocusCount } from '../vaults/use-focus-count'
import { useVaultData } from '../vaults/use-vault-data'
import { DECK_NAMES, LOAD_ERROR } from './messages'

const loadToday = () => window.mairu.review.show('today')

/** O que há para revisar hoje. "Rever hoje" vem primeiro e só existe com cards (RN-28, RN-29). */
export function ReviewEntry({ onStart }: { onStart: (deck: ReviewDeck) => void }) {
  // Com o app aberto de um dia para o outro, novos cards vencem.
  const review = useVaultData(loadToday, useFocusCount())

  if (review.status === 'loading') return null
  if (review.status === 'failed') return <p role="alert">{LOAD_ERROR}</p>
  const { today, again } = review.data.remaining
  return (
    <section aria-label="Revisão" className="flex flex-col gap-3">
      {again > 0 && <DeckEntry deck="again" cards={again} action="Rever" onStart={onStart} />}
      <DeckEntry deck="today" cards={today} action="Revisar" onStart={onStart} />
    </section>
  )
}

function DeckEntry({
  deck,
  cards,
  action,
  onStart,
}: {
  deck: ReviewDeck
  cards: number
  action: string
  onStart: (deck: ReviewDeck) => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-stone-300 bg-white p-4">
      <div>
        <h2 className="text-xl font-semibold">{DECK_NAMES[deck]}</h2>
        <p className="text-stone-600">{cards > 0 ? countCards(cards) : 'Nada para revisar agora.'}</p>
      </div>
      {cards > 0 && (
        <Button variant="primary" onClick={() => onStart(deck)}>
          {action}
        </Button>
      )}
    </div>
  )
}
