import { useEffect, useRef } from 'react'
import type { ReviewCard as Card } from '../../../shared/ipc'
import { AudioPlayer } from '../../components/AudioPlayer'
import { MarkdownText } from '../../components/MarkdownText'

/** Use uma `key` por vez que o card aparece: o foco vai para ele, e o áudio anterior para. */
export function ReviewCard({ card, flipped }: { card: Card; flipped: boolean }) {
  const frontRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLDivElement>(null)

  // O botão que tinha o foco sai da tela. Assim, o leitor de tela também lê o lado que apareceu.
  useEffect(() => {
    const side = flipped ? backRef.current : frontRef.current
    side?.focus()
  }, [flipped])

  return (
    <article className="flex flex-col gap-4 rounded border border-stone-300 bg-white p-6">
      <div ref={frontRef} tabIndex={-1} role="group" aria-label="Frente" className="text-lg font-medium outline-none">
        {card.front ? <MarkdownText>{card.front}</MarkdownText> : <Empty>Só áudio</Empty>}
      </div>
      {card.audio && <AudioPlayer key={card.audio} path={card.audio} label="áudio do card" />}
      {flipped && (
        <div
          ref={backRef}
          tabIndex={-1}
          role="group"
          aria-label="Verso"
          className="border-t border-stone-300 pt-4 text-lg outline-none"
        >
          {card.back ? <MarkdownText>{card.back}</MarkdownText> : <Empty>Sem verso</Empty>}
        </div>
      )}
    </article>
  )
}

function Empty({ children }: { children: string }) {
  return <p className="font-normal text-stone-600">{children}</p>
}
