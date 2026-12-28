import { useEffect, useRef } from 'react'
import type { ReviewDeck, ReviewState } from '../../../shared/ipc'
import mascot from '../../assets/mairu-mascote-animada.svg'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { countCards } from '../decks/messages'
import { DECK_NAMES } from './messages'

/** O outro deck pode ter cards: os pulados agora ou os de hoje. */
export function SessionEnd({
  deck,
  remaining,
  onStart,
}: {
  deck: ReviewDeck
  remaining: ReviewState['remaining']
  onStart: (deck: ReviewDeck) => void
}) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => titleRef.current?.focus(), [])
  const other = deck === 'today' ? 'again' : 'today'

  return (
    <Card tone="inverse" spots="corners" className="animate-bloom flex flex-col items-center gap-5 text-center">
      <img src={mascot} alt="" className="animate-pop h-54 sm:h-64" />
      <h2
        ref={titleRef}
        tabIndex={-1}
        className="font-display text-phrase font-bold tracking-normal text-balance outline-none"
      >
        Nenhum card falta neste deck
      </h2>
      {remaining[other] > 0 ? (
        <>
          <p className="text-on-inverse-2">
            {DECK_NAMES[other]}: {countCards(remaining[other])}
          </p>
          <Button variant="inverse" onClick={() => onStart(other)}>
            {other === 'again' ? 'Rever agora' : 'Revisar agora'}
          </Button>
        </>
      ) : (
        <p className="text-on-inverse-2">Você terminou a revisão de hoje.</p>
      )}
    </Card>
  )
}
