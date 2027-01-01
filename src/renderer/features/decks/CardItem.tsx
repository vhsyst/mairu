import { memo } from 'react'
import type { CardDetails } from '../../../shared/ipc'
import { audioName } from '../../components/audio-change'
import { formatPreciseTime } from '../../components/audio-playback'
import { AudioPlayer } from '../../components/AudioPlayer'
import { IconButton } from '../../components/IconButton'
import { DeleteIcon, EditIcon, MoveIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { MarkdownText } from '../../components/MarkdownText'
import { MoreMenu } from '../../components/MoreMenu'

/** A cada mudança, a lista inteira vem de novo: só o card com outra versão é redesenhado. */
export const CardItem = memo(
  function CardItem({
    card,
    position,
    onEdit,
    onMove,
    onDelete,
  }: {
    card: CardDetails
    position: number
    onEdit: (card: CardDetails) => void
    onMove: (card: CardDetails) => void
    onDelete: (card: CardDetails) => void
  }) {
    const t = useTexts()
    const precise = (seconds: number) => formatPreciseTime(seconds, t.format.decimalMark)
    return (
      // Um clique seleciona o card, para o `E` e o `R`. Pelo teclado, basta o foco em um botão dele.
      <li
        data-card={card.id}
        tabIndex={-1}
        className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 rounded-tile px-3 py-2 transition-colors duration-200 focus-within:bg-canvas hover:bg-canvas sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:px-4"
      >
        <div role="group" aria-label={t.review.front} className="font-semibold">
          {card.front ? <MarkdownText>{card.front}</MarkdownText> : <Empty>{t.review.audioOnly}</Empty>}
        </div>
        <div role="group" aria-label={t.review.back} className="col-span-full sm:col-span-1">
          {card.back ? <MarkdownText>{card.back}</MarkdownText> : <Empty>{t.review.noBack}</Empty>}
        </div>
        {card.audio && (
          <div className="col-span-full flex flex-col gap-1">
            <AudioPlayer key={card.audio} path={card.audio} clip={card.clip} label={t.audio.ofCardAt(position)} />
            <p className="text-caption break-all text-ink-2">
              {t.audio.current(audioName(card.audio))}
              {card.clip && ` (${t.clip.range(precise(card.clip.start), precise(card.clip.end))})`}
            </p>
          </div>
        )}
        <div className="col-start-2 row-start-1 flex gap-1 self-start sm:col-start-3">
          <IconButton icon={EditIcon} label={t.cards.editAt(position)} tone="quiet" shortcut="E" onClick={() => onEdit(card)} />
          <MoreMenu
            label={t.cards.moreAt(position)}
            tone="quiet"
            actions={[
              { name: t.cards.move, icon: MoveIcon, onSelect: () => onMove(card) },
              { name: t.cards.delete, icon: DeleteIcon, onSelect: () => onDelete(card) },
            ]}
          />
        </div>
      </li>
    )
  },
  (before, after) =>
    before.card.id === after.card.id &&
    before.card.revision === after.card.revision &&
    before.position === after.position &&
    before.onEdit === after.onEdit &&
    before.onMove === after.onMove &&
    before.onDelete === after.onDelete,
)

function Empty({ children }: { children: string }) {
  return <p className="font-normal text-ink-2">{children}</p>
}
