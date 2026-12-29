import type { Ref } from 'react'
import type { StoryPart } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { AudioPlayer } from '../../components/AudioPlayer'
import { Card } from '../../components/Card'
import { Checkbox } from '../../components/Checkbox'
import { MarkdownText } from '../../components/MarkdownText'
import { Tag } from '../../components/Tag'
import { PART_TEXT } from '../notes/text-highlight'

/** Uma parte da história: lida, a atual ou uma que falta (RF-12). */
export function StoryPartCard({
  part,
  position,
  read,
  current,
  fontSize,
  failure,
  onMark,
  ref,
}: {
  part: StoryPart
  /** A partir de 1. */
  position: number
  read: boolean
  current: boolean
  /** Em px. */
  fontSize: number
  failure: string | null
  onMark: (read: boolean) => void
  ref?: Ref<HTMLElement>
}) {
  const titleId = `part-${position}-title`
  return (
    <Card
      ref={ref}
      // Só recebe o foco para o Tab continuar daqui. Não é um controle, e por isso não tem contorno.
      tabIndex={-1}
      tone={read ? 'soft' : current ? 'current' : 'surface'}
      aria-labelledby={titleId}
      className="flex scroll-mt-5 flex-col gap-4 outline-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id={titleId} className="text-base">
            Parte {position}
          </h2>
          {current && <Tag tone="mark">Você está aqui</Tag>}
        </div>
        <Checkbox
          label={read ? 'Lida' : 'Marcar como lida'}
          name={read ? `Parte ${position}: Lida` : `Parte ${position}: Marcar como lida`}
          checked={read}
          onChange={onMark}
        />
      </div>
      <AlertMessage>{failure}</AlertMessage>
      {part.text && (
        <div {...{ [PART_TEXT]: position - 1 }} className="leading-[1.75]" style={{ fontSize }}>
          <MarkdownText>{part.text}</MarkdownText>
        </div>
      )}
      {part.audio && (
        <AudioPlayer
          key={part.audio}
          path={part.audio}
          label={`áudio da parte ${position}`}
          tone={read ? 'surface' : 'soft'}
        />
      )}
    </Card>
  )
}
