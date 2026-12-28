import { memo } from 'react'
import type { CardDetails } from '../../../shared/ipc'
import { AudioPlayer } from '../../components/AudioPlayer'
import { Button } from '../../components/Button'
import { MarkdownText } from '../../components/MarkdownText'
import { audioName } from './messages'

/** A cada mudança, a lista inteira vem de novo: só o card com outra versão é redesenhado. */
export const CardItem = memo(
  function CardItem({
    card,
    position,
    onEdit,
    onDelete,
  }: {
    card: CardDetails
    position: number
    onEdit: (card: CardDetails) => void
    onDelete: (card: CardDetails) => void
  }) {
    return (
      <li className="flex flex-col gap-3 rounded border border-stone-300 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-6">
          <div role="group" aria-label="Frente" className="min-w-0 font-medium">
            {card.front ? <MarkdownText>{card.front}</MarkdownText> : <Empty>Só áudio</Empty>}
          </div>
          <div
            role="group"
            aria-label="Verso"
            className="min-w-0 border-t border-stone-300 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6"
          >
            {card.back ? <MarkdownText>{card.back}</MarkdownText> : <Empty>Sem verso</Empty>}
          </div>
        </div>
        {card.audio && <AudioPlayer key={card.audio} path={card.audio} label={`áudio do card ${position}`} />}
        <div className="flex flex-wrap items-center gap-2">
          {card.audio && <p className="text-sm break-all text-stone-600">Áudio: {audioName(card.audio)}</p>}
          <div className="ml-auto flex gap-2">
            <Button onClick={() => onEdit(card)} aria-label={`Editar card ${position}`}>
              Editar
            </Button>
            <Button onClick={() => onDelete(card)} aria-label={`Excluir card ${position}`}>
              Excluir
            </Button>
          </div>
        </div>
      </li>
    )
  },
  (before, after) =>
    before.card.id === after.card.id &&
    before.card.revision === after.card.revision &&
    before.position === after.position &&
    before.onEdit === after.onEdit &&
    before.onDelete === after.onDelete,
)

function Empty({ children }: { children: string }) {
  return <p className="font-normal text-stone-600">{children}</p>
}
