import type { StorySummary } from '../../../shared/ipc'
import { useTexts } from '../../components/language-store'

/** Um segmento por parte: lida, atual e as que faltam. O texto ao lado diz o mesmo, sem depender da cor. */
export function StoryProgress({
  status,
  read,
  currentPart,
  onCanvas = false,
}: Pick<StorySummary, 'status' | 'read' | 'currentPart'> & {
  /** Fora de um card, direto no fundo da tela. */
  onCanvas?: boolean
}) {
  const t = useTexts()
  const colorOf = (isRead: boolean, index: number) => {
    if (isRead) return 'bg-accent'
    if (status === 'reading' && index === currentPart) return 'bg-mark'
    return status === 'finished' && !onCanvas ? 'bg-surface' : 'bg-soft'
  }
  return (
    <span className="flex w-full flex-col gap-2">
      <span aria-hidden="true" className="flex h-2.5 gap-px overflow-hidden rounded-full">
        {read.map((isRead, index) => (
          <span key={index} className={`min-w-0 flex-1 transition-colors duration-200 ${colorOf(isRead, index)}`} />
        ))}
      </span>
      <span className="text-caption text-ink-2">{t.stories.progress(read.filter(Boolean).length, read.length)}</span>
    </span>
  )
}
