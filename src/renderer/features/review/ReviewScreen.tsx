import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Rating, ReviewDeck, ReviewState } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { AudioPlayer } from '../../components/AudioPlayer'
import { IconButton } from '../../components/IconButton'
import { CloseIcon, UndoIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { useVaultData } from '../vaults/use-vault-data'
import { playCardExit } from './card-exit'
import { describeFailure, SKIP } from './messages'
import { RatingButtons } from './RatingButtons'
import { ReviewCard } from './ReviewCard'
import { ReviewProgress } from './ReviewProgress'
import { SessionEnd } from './SessionEnd'

/** Os controles que já usam o espaço. */
const CONTROLS = 'button, input, select, textarea, a'

/** As bordas dos próximos cards, atrás do atual. */
const STACK = ['translate-y-3.5 scale-95 opacity-60 dark:opacity-100', 'translate-y-7 scale-90 opacity-30 dark:opacity-55']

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
  const t = useTexts()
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
  const exitRef = useRef<HTMLDivElement>(null)
  const exitSideRef = useRef<'left' | 'right' | null>(null)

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
      setFailure(t.files.saveError)
    }
    setRecording((started) => started && { ...started, finished: true })
  }

  function answer(rating: Rating) {
    // RN-18: sem ver o verso, só dá para dizer que não lembrou.
    if (!card || (!flipped && rating !== SKIP)) return
    void record(async () => {
      const outcome = await window.mairu.review.answerCard(card.id, card.lastReviewAt, rating)
      if (outcome.status !== 'saved') return describeFailure(t, outcome)
      exitSideRef.current = rating === SKIP ? 'left' : 'right'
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
      if (outcome.status !== 'undone') return describeFailure(t, outcome)
      exitSideRef.current = null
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

  /** O card respondido sai para o lado da resposta. Ao desfazer ou fechar, ele só some. */
  function leave(element: HTMLElement) {
    if (exitSideRef.current && exitRef.current) playCardExit(element, exitRef.current, exitSideRef.current)
    exitSideRef.current = null
  }

  const waiting = Math.min((review?.remaining[deck] ?? 0) - 1, STACK.length)
  return (
    // Até as bordas da janela, para o card que sai não criar uma barra de rolagem.
    <div className="-mx-4 overflow-x-clip px-4 pb-10 sm:-mx-6 sm:px-6">
      <div className="mx-auto flex max-w-190 flex-col gap-5">
        <h1 className="sr-only">{t.review.decks[deck]}</h1>
        <header className="flex items-center gap-3 pb-2">
          <IconButton icon={CloseIcon} label={t.review.close} onClick={onClose} />
          {review && progress.total > 0 ? (
            <ReviewProgress done={progress.done} total={progress.total} />
          ) : (
            <span className="flex-1" />
          )}
          <IconButton
            icon={UndoIcon}
            label={t.review.undo}
            onClick={undo}
            disabled={!lastAnswer}
            aria-keyshortcuts="Control+Z Meta+Z"
          />
        </header>
        <AlertMessage>{result.status === 'failed' ? t.review.loadError : failure}</AlertMessage>
        {card && (
          <>
            <div className="relative isolate mb-7">
              {STACK.slice(0, waiting).map((position) => (
                <div
                  key={position}
                  aria-hidden="true"
                  className={`absolute inset-0 -z-10 origin-bottom rounded-flashcard bg-stack ${position}`}
                />
              ))}
              <ReviewCard
                key={turn}
                card={card}
                tag={t.review.decks[deck]}
                flipped={flipped}
                onFlip={() => setFlipped(true)}
                onLeave={leave}
              />
              <div ref={exitRef} className="pointer-events-none absolute inset-x-0 top-0" />
            </div>
            {/* Fora do card, para o som continuar enquanto ele gira. */}
            {card.audio && <AudioPlayer key={`${turn} ${card.audio}`} path={card.audio} label={t.audio.ofCard} />}
            <RatingButtons flipped={flipped} onAnswer={answer} />
          </>
        )}
        {review && !card && (
          <SessionEnd deck={deck} done={done} remaining={review.remaining} onStart={onStart} onClose={onClose} />
        )}
      </div>
    </div>
  )
}
