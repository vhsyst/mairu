import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AlertMessage } from '../../components/AlertMessage'
import { AudioPlayer } from '../../components/AudioPlayer'
import { Button } from '../../components/Button'
import { IconButton } from '../../components/IconButton'
import { BackIcon, CloseIcon, NextIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { ReviewCard } from '../review/ReviewCard'
import { useVaultData } from '../vaults/use-vault-data'

/** Os controles que já usam o espaço. */
const CONTROLS = 'button, input, select, textarea, a'
/** Os que já usam as setas, como a barra do player. */
const ARROW_CONTROLS = 'input, select, textarea'

const ignoreLeave = () => {}

/** Todos os cards do deck, um por vez. Não pede nota nem grava nada (RF-26, RN-12). */
export function BrowseScreen({ deckId, onClose }: { deckId: string; onClose: () => void }) {
  const t = useTexts()
  const load = useCallback(() => window.mairu.decks.show(deckId), [deckId])
  const result = useVaultData(load)
  const deck = result.status === 'ready' ? result.data : null
  const cards = deck?.cards ?? []

  /** O id mantém o lugar se a lista mudar por fora. A posição serve se o próprio card sumir. */
  const [place, setPlace] = useState<{ id: string | null; position: number }>({ id: null, position: 0 })
  const [flippedId, setFlippedId] = useState<string | null>(null)
  const found = cards.findIndex(({ id }) => id === place.id)
  const position = found === -1 ? Math.max(0, Math.min(place.position, cards.length - 1)) : found
  const card = cards[position] ?? null

  function goTo(next: number) {
    const target = cards[next]
    if (!target) return
    setPlace({ id: target.id, position: next })
    setFlippedId(null)
  }
  const flip = () => card && setFlippedId(card.id)

  function handleKey(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const target = event.target instanceof Element ? event.target : null
    if (event.key === ' ') {
      if (target?.closest(CONTROLS)) return
      // Sem isto, o espaço rolaria a página.
      event.preventDefault()
      if (!event.repeat) flip()
      return
    }
    if (target?.closest(ARROW_CONTROLS)) return
    if (event.key === 'ArrowLeft') goTo(position - 1)
    if (event.key === 'ArrowRight') goTo(position + 1)
  }

  const handleKeyRef = useRef(handleKey)
  useLayoutEffect(() => {
    handleKeyRef.current = handleKey
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyRef.current(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-190 flex-col gap-5 pb-10">
      <header className="flex items-center gap-3 pb-2">
        <IconButton icon={CloseIcon} label={t.browse.back} onClick={onClose} />
        {deck && <h1 className="min-w-0 flex-1 break-words">{deck.name}</h1>}
        {card && (
          <p className="shrink-0 text-ink-2 tabular-nums">
            {t.common.position(position + 1, cards.length)}
          </p>
        )}
      </header>
      {result.status === 'failed' && <AlertMessage>{t.decks.loadError}</AlertMessage>}
      {result.status === 'ready' && !deck && <AlertMessage>{t.decks.missing}</AlertMessage>}
      {deck && !card && <p className="text-ink-2">{t.browse.empty}</p>}
      {deck && card && (
        <>
          <ReviewCard
            key={card.id}
            card={card}
            tag={t.review.front}
            flipped={flippedId === card.id}
            onFlip={flip}
            onLeave={ignoreLeave}
          />
          {card.audio && <AudioPlayer key={`${card.id} ${card.audio}`} path={card.audio} label={t.audio.ofCard} />}
          <div className="flex justify-between gap-3">
            <Button
              icon={BackIcon}
              disabled={position === 0}
              aria-keyshortcuts="ArrowLeft"
              onClick={() => goTo(position - 1)}
            >
              {t.browse.previous}
            </Button>
            <Button
              icon={NextIcon}
              disabled={position === cards.length - 1}
              aria-keyshortcuts="ArrowRight"
              onClick={() => goTo(position + 1)}
            >
              {t.browse.next}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
