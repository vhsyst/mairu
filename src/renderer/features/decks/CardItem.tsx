import { Pencil, Trash2 } from 'lucide-react'
import { memo } from 'react'
import type { CardDetails } from '../../../shared/ipc'
import { audioName } from '../../components/audio-change'
import { AudioPlayer } from '../../components/AudioPlayer'
import { IconButton } from '../../components/IconButton'
import { MarkdownText } from '../../components/MarkdownText'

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
      <li className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 rounded-tile px-3 py-2 transition-colors duration-200 hover:bg-canvas sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:px-4">
        <div role="group" aria-label="Frente" className="font-semibold">
          {card.front ? <MarkdownText>{card.front}</MarkdownText> : <Empty>Só áudio</Empty>}
        </div>
        <div role="group" aria-label="Verso" className="col-span-full sm:col-span-1">
          {card.back ? <MarkdownText>{card.back}</MarkdownText> : <Empty>Sem verso</Empty>}
        </div>
        {card.audio && (
          <div className="col-span-full flex flex-col gap-1">
            <AudioPlayer key={card.audio} path={card.audio} label={`áudio do card ${position}`} />
            <p className="text-caption break-all text-ink-2">Áudio: {audioName(card.audio)}</p>
          </div>
        )}
        <div className="col-start-2 row-start-1 flex gap-1 self-start sm:col-start-3">
          <IconButton icon={Pencil} label={`Editar card ${position}`} tone="quiet" onClick={() => onEdit(card)} />
          <IconButton icon={Trash2} label={`Excluir card ${position}`} tone="quiet" onClick={() => onDelete(card)} />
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
  return <p className="font-normal text-ink-2">{children}</p>
}
