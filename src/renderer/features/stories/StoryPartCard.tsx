import type { Ref } from 'react'
import type { StoryPart } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { AudioPlayer } from '../../components/AudioPlayer'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Checkbox } from '../../components/Checkbox'
import { TranslationIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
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
  translated,
  onToggleTranslation,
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
  /** Se a tradução está à vista. */
  translated: boolean
  onToggleTranslation: () => void
  onMark: (read: boolean) => void
  ref?: Ref<HTMLElement>
}) {
  const t = useTexts()
  const titleId = `part-${position}-title`
  return (
    <Card
      ref={ref}
      // Só recebe o foco para o Tab continuar daqui. Não é um controle, e por isso não tem contorno.
      tabIndex={-1}
      tone={read ? 'done' : current ? 'current' : 'surface'}
      aria-labelledby={titleId}
      className="flex scroll-mt-5 flex-col gap-5 outline-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id={titleId} className="text-base">
            {t.reading.part(position)}
          </h2>
          {current && <Tag tone="mark">{t.reading.current}</Tag>}
        </div>
        <Checkbox
          label={read ? t.reading.read : t.reading.markAsRead}
          name={read ? t.reading.partRead(position) : t.reading.markPartAsRead(position)}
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
      {part.translation && translated && (
        <div
          id={`part-${position}-translation`}
          role="group"
          aria-label={t.reading.translationOf(position)}
          {...{ 'data-part-translation': position - 1 }}
          className="leading-[1.75] text-ink-2"
          style={{ fontSize }}
        >
          <MarkdownText>{part.translation}</MarkdownText>
        </div>
      )}
      {part.translation && (
        <div className="-my-2 -ml-6">
          <Button
            variant="quiet"
            icon={TranslationIcon}
            aria-label={translated ? t.reading.hideTranslationOf(position) : t.reading.showTranslationOf(position)}
            title={current ? `${translated ? t.reading.hideTranslation : t.reading.showTranslation} (T)` : undefined}
            aria-expanded={translated}
            aria-controls={translated ? `part-${position}-translation` : undefined}
            onClick={onToggleTranslation}
          >
            {translated ? t.reading.hideTranslation : t.reading.showTranslation}
          </Button>
        </div>
      )}
      {part.audio && (
        <AudioPlayer
          key={part.audio}
          path={part.audio}
          label={t.audio.ofPart(position)}
          tone={read ? 'surface' : 'soft'}
        />
      )}
    </Card>
  )
}
