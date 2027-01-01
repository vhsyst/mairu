import { useCallback, useRef, useState } from 'react'
import type { CardDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { pausePlayback, replayAudio } from '../../components/audio-playback'
import { AudioPlayer } from '../../components/AudioPlayer'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { IconButton } from '../../components/IconButton'
import { BackIcon, CloseIcon, EditIcon, NextIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { useShortcuts } from '../../components/shortcuts'
import { ReviewCard } from '../review/ReviewCard'
import { useVaultData } from '../vaults/use-vault-data'
import { CardForm } from './CardForm'

const ignoreLeave = () => {}

/** Todos os cards do deck, um por vez. Não pede nota nem grava revisões (RF-26, RN-12). */
export function BrowseScreen({ deckId, onClose }: { deckId: string; onClose: () => void }) {
  const t = useTexts()
  const load = useCallback(() => window.mairu.decks.show(deckId), [deckId])
  const result = useVaultData(load)
  const deck = result.status === 'ready' ? result.data : null
  const cards = deck?.cards ?? []

  /** O id mantém o lugar se a lista mudar por fora. A posição serve se o próprio card sumir. */
  const [place, setPlace] = useState<{ id: string | null; position: number }>({ id: null, position: 0 })
  const [flippedId, setFlippedId] = useState<string | null>(null)
  /** O card como estava ao abrir a edição. */
  const [editing, setEditing] = useState<CardDetails | null>(null)
  const audioRef = useRef<HTMLDivElement>(null)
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

  function edit() {
    if (!card) return
    pausePlayback()
    setEditing(card)
  }

  useShortcuts({
    flip,
    previous: () => goTo(position - 1),
    next: () => goTo(position + 1),
    replay: () => replayAudio(audioRef.current?.querySelector('audio')),
    edit,
  })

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
        {card && <IconButton icon={EditIcon} label={t.cards.edit} shortcut="E" onClick={edit} />}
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
          {card.audio && (
            <div ref={audioRef}>
              <AudioPlayer key={`${card.id} ${card.audio}`} path={card.audio} clip={card.clip} label={t.audio.ofCard} />
            </div>
          )}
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
      {editing && (
        <Dialog labelledBy="card-form-title" onClose={() => setEditing(null)}>
          <CardForm card={editing} onClose={() => setEditing(null)} />
        </Dialog>
      )}
    </div>
  )
}
