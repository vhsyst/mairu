import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Rating, ReviewDeck, ReviewState } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { countCards } from '../decks/messages'
import { useVaultData } from '../vaults/use-vault-data'
import { DECK_NAMES, describeFailure, LOAD_ERROR, RECORD_ERROR, SKIP } from './messages'
import { RatingButtons } from './RatingButtons'
import { ReviewCard } from './ReviewCard'

/** Os controles que já usam o espaço. */
const CONTROLS = 'button, input, select, textarea, a'

interface Progress {
  done: number
  total: number
}

/** Uma gravação. Até ela terminar e o próximo card chegar, nada mais é respondido. */
interface Recording {
  finished: boolean
  /** O que estava na tela ao começar. */
  review: ReviewState
  progress: Progress
}

/** Uma sessão de revisão. Use o deck como `key`. */
export function ReviewScreen({
  deck,
  onClose,
  onStart,
}: {
  deck: ReviewDeck
  onClose: () => void
  onStart: (deck: ReviewDeck) => void
}) {
  const load = useCallback(() => window.mairu.review.show(deck), [deck])
  const result = useVaultData(load)
  const review = result.status === 'ready' ? result.data : null
  const card = review?.card ?? null
  // O mesmo card pode voltar em seguida, em "Rever hoje" ou ao desfazer.
  const turn = card && `${card.id} ${card.lastReviewAt}`

  const [flipped, setFlipped] = useState(false)
  // Todo card aparece pela frente, também ao voltar por um desfazer.
  const [shownTurn, setShownTurn] = useState(turn)
  if (shownTurn !== turn) {
    setShownTurn(turn)
    setFlipped(false)
  }
  const [done, setDone] = useState(0)
  const [lastAnswer, setLastAnswer] = useState<{ id: string; advanced: boolean } | null>(null)
  const [recording, setRecording] = useState<Recording | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  const busy = recording !== null && (!recording.finished || recording.review === review)
  const current = { done, total: done + (review?.remaining[deck] ?? 0) }
  // A resposta gravada e a fila nova não chegam juntas: a contagem só muda com as duas.
  const progress = busy ? recording.progress : current

  /** `action` devolve o aviso de falha, ou `null` se gravou. */
  async function record(action: () => Promise<string | null>) {
    if (!review || busy) return
    setRecording({ finished: false, review, progress: current })
    setFailure(null)
    try {
      setFailure(await action())
    } catch {
      setFailure(RECORD_ERROR)
    }
    setRecording((started) => started && { ...started, finished: true })
  }

  function answer(rating: Rating) {
    // RN-18: sem ver o verso, só dá para dizer que não lembrou.
    if (!card || (!flipped && rating !== SKIP)) return
    void record(async () => {
      const outcome = await window.mairu.review.answerCard(card.id, card.lastReviewAt, rating)
      if (outcome.status !== 'saved') return describeFailure(outcome)
      // RN-25: pular de novo mantém o card em "Rever hoje".
      const advanced = deck === 'today' || rating !== SKIP
      if (advanced) setDone(done + 1)
      setLastAnswer({ id: outcome.answerId, advanced })
      return null
    })
  }

  function undo() {
    if (!lastAnswer) return
    void record(async () => {
      const outcome = await window.mairu.review.undoAnswer(lastAnswer.id)
      if (outcome.status !== 'undone') return describeFailure(outcome)
      if (lastAnswer.advanced) setDone(done - 1)
      setLastAnswer(null)
      return null
    })
  }

  function handleKey(event: KeyboardEvent) {
    const target = event.target instanceof Element ? event.target : null
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      if (!event.repeat) undo()
      return
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === ' ') {
      if (target?.closest(CONTROLS)) return
      // Sem isto, o espaço rolaria a página.
      event.preventDefault()
      if (!event.repeat) setFlipped(true)
      return
    }
    // Em uma lista, os números escolhem uma opção.
    if (event.repeat || target?.closest('select')) return
    if (['1', '2', '3', '4'].includes(event.key)) answer(Number(event.key) as Rating)
  }

  const handleKeyRef = useRef(handleKey)
  // Antes de o card aparecer: uma tecla logo em seguida ainda responderia ao que estava na tela.
  useLayoutEffect(() => {
    handleKeyRef.current = handleKey
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyRef.current(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <>
      <div className="flex flex-wrap justify-between gap-2">
        <Button onClick={onClose}>← Painel</Button>
        <Button onClick={undo} disabled={!lastAnswer} aria-keyshortcuts="Control+Z Meta+Z">
          Desfazer última resposta
        </Button>
      </div>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{DECK_NAMES[deck]}</h1>
        {review && progress.total > 0 && (
          <div className="flex items-center gap-3">
            <progress
              aria-label="Progresso da sessão"
              value={progress.done}
              max={progress.total}
              className="h-2 min-w-0 flex-1 appearance-none [&::-webkit-progress-bar]:bg-stone-300 [&::-webkit-progress-value]:bg-stone-900"
            />
            <span className="text-sm text-stone-600 tabular-nums">
              {progress.done} de {progress.total}
            </span>
          </div>
        )}
      </header>
      <p role="alert" className="text-red-800 empty:hidden">
        {result.status === 'failed' ? LOAD_ERROR : failure}
      </p>
      {card && (
        <>
          <ReviewCard key={turn} card={card} flipped={flipped} />
          {!flipped && (
            <div>
              <Button variant="primary" onClick={() => setFlipped(true)} aria-keyshortcuts="Space">
                Mostrar verso
              </Button>
            </div>
          )}
          <RatingButtons flipped={flipped} onAnswer={answer} />
        </>
      )}
      {review && !card && <SessionEnd deck={deck} remaining={review.remaining} onStart={onStart} />}
    </>
  )
}

/** O outro deck pode ter cards: os pulados agora ou os de hoje. */
function SessionEnd({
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
    <section className="flex flex-col items-start gap-3 rounded border border-stone-300 bg-white p-6">
      <h2 ref={titleRef} tabIndex={-1} className="text-xl font-semibold outline-none">
        Nenhum card falta neste deck
      </h2>
      {remaining[other] > 0 ? (
        <>
          <p>
            {DECK_NAMES[other]}: {countCards(remaining[other])}
          </p>
          <Button variant="primary" onClick={() => onStart(other)}>
            {other === 'again' ? 'Rever agora' : 'Revisar agora'}
          </Button>
        </>
      ) : (
        <p className="text-stone-600">Você terminou a revisão de hoje.</p>
      )}
    </section>
  )
}
