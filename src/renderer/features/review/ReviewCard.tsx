import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import type { ReviewCard as Card } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { FlipIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { MarkdownText } from '../../components/MarkdownText'
import { Spots } from '../../components/Spots'
import { Tag } from '../../components/Tag'

const FACE =
  'col-start-1 row-start-1 flex min-h-75 min-w-0 flex-col items-center gap-5 rounded-flashcard p-6 text-center shadow-raised backface-hidden sm:min-h-90 sm:p-8'

/** Acima disto, a letra grande faria o card passar da janela. */
const LONG_TEXT = 140

/**
 * O flashcard, que gira para mostrar o verso. Use uma `key` por vez que o card aparece: o foco vai
 * para ele. `onLeave` recebe o elemento que está saindo da tela.
 */
export function ReviewCard({
  card,
  tag,
  flipped,
  onFlip,
  onLeave,
}: {
  card: Pick<Card, 'front' | 'back'>
  /** A etiqueta da frente. */
  tag: string
  flipped: boolean
  onFlip: () => void
  onLeave: (element: HTMLElement) => void
}) {
  const t = useTexts()
  const cardRef = useRef<HTMLElement>(null)
  const frontRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLDivElement>(null)

  // O botão que tinha o foco sai da tela. Assim, o leitor de tela também lê o lado que apareceu.
  useEffect(() => {
    const side = flipped ? backRef.current : frontRef.current
    side?.focus()
  }, [flipped])

  const onLeaveRef = useRef(onLeave)
  useLayoutEffect(() => {
    onLeaveRef.current = onLeave
  })
  useLayoutEffect(() => {
    const element = cardRef.current
    return () => {
      if (element) onLeaveRef.current(element)
    }
  }, [])

  return (
    <article ref={cardRef} className="animate-deal relative perspective-[1600px]">
      <div
        className={`grid transition-transform duration-420 ease-smooth transform-3d ${flipped ? 'rotate-y-180' : ''}`}
      >
        <div inert={flipped} className={`bg-surface inset-ring inset-ring-raise ${FACE}`}>
          <Tag>{tag}</Tag>
          <Side sideRef={frontRef} name={t.review.front} text={card.front} empty={t.review.audioOnly} />
          <div className="flex h-12 items-center">
            {!flipped && (
              <Button variant="primary" icon={FlipIcon} onClick={onFlip} aria-keyshortcuts="Space">
                {t.review.showBack}
                <kbd
                  aria-hidden="true"
                  className="rounded-check border-[1.5px] px-1.5 py-1 font-sans text-xs leading-none"
                >
                  {t.review.spaceKey}
                </kbd>
              </Button>
            )}
          </div>
        </div>
        {/* Antes de virar, o verso nem está na página (RN-18). */}
        {flipped && (
          <div
            className={`relative isolate rotate-y-180 overflow-hidden bg-inverse text-on-inverse [--focus:var(--on-inverse)] ${FACE}`}
          >
            <Spots place="corners" />
            <Tag tone="inverse">{t.review.back}</Tag>
            {card.front && (
              <div className="max-w-full text-on-inverse-2 [&>div]:line-clamp-2">
                <MarkdownText>{card.front}</MarkdownText>
              </div>
            )}
            <Side sideRef={backRef} name={t.review.back} text={card.back} empty={t.review.noBack} />
          </div>
        )}
      </div>
    </article>
  )
}

function Side({
  sideRef,
  name,
  text,
  empty,
}: {
  sideRef: RefObject<HTMLDivElement | null>
  name: string
  text: string
  empty: string
}): ReactNode {
  const size = text.length > LONG_TEXT ? 'text-xl' : 'max-w-[18ch] text-[1.75rem] sm:text-flashcard'
  return (
    <div
      ref={sideRef}
      tabIndex={-1}
      role="group"
      aria-label={name}
      className={`my-auto max-w-full min-w-0 leading-tight font-semibold tracking-tight text-balance outline-none [&_ol]:mx-auto [&_ol]:text-left [&_ul]:mx-auto [&_ul]:text-left ${size}`}
    >
      {text ? <MarkdownText>{text}</MarkdownText> : <p>{empty}</p>}
    </div>
  )
}
