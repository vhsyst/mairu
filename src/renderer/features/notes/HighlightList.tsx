import { type Ref, useState } from 'react'
import type { HighlightDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { describeBlockedDeletion } from '../../components/failure-messages'
import { IconButton } from '../../components/IconButton'
import { DeleteIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { describePlace } from './messages'

/** O caminho até os grifos para quem usa o teclado ou o leitor de tela: a pintura não é um elemento. */
export function HighlightList({
  highlights,
  partIds,
  ref,
  onOpen,
  onRemoved,
}: {
  highlights: readonly HighlightDetails[]
  /** Na ordem de leitura. */
  partIds: readonly (string | null)[]
  /** Recebe o foco quando o grifo aberto é removido. */
  ref: Ref<HTMLElement>
  onOpen: (highlight: HighlightDetails, opener: HTMLElement) => void
  /** Um grifo sem lugar foi removido daqui. */
  onRemoved: () => void
}) {
  const t = useTexts()
  const [removing, setRemoving] = useState(false)
  const [message, setMessage] = useState('')

  async function remove({ id, revision }: HighlightDetails) {
    if (removing) return
    setRemoving(true)
    setMessage('')
    try {
      const outcome = await window.mairu.notes.delete(id, revision)
      if (outcome.status === 'deleted') onRemoved()
      else setMessage(describeBlockedDeletion(t, outcome))
    } catch {
      setMessage(t.files.deleteError)
    } finally {
      setRemoving(false)
    }
  }

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby="highlights-title"
      className="flex min-w-0 flex-col gap-3 outline-none"
    >
      <h3 id="highlights-title" className="px-3 pt-2 font-semibold">
        {t.notes.highlights}
      </h3>
      <AlertMessage>{message}</AlertMessage>
      {highlights.length === 0 ? (
        <p className="px-3 pb-2 text-sm text-ink-2">{t.notes.noHighlights}</p>
      ) : (
        <ul aria-labelledby="highlights-title" className="flex flex-col gap-1">
          {highlights.map((highlight) => {
            const { id, quote, range, note, partId } = highlight
            const text = (
              <>
                <span className="line-clamp-2 max-w-full font-semibold break-words">
                  <span className={range ? 'bg-mark text-on-mark' : ''}>{quote}</span>
                </span>
                <span className="text-caption text-ink-2">{describePlace(t, highlight, partIds.indexOf(partId))}</span>
              </>
            )
            return (
              <li key={id} data-note={id} className="min-w-0">
                {range || note ? (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={(event) => onOpen(highlight, event.currentTarget)}
                    className="flex min-h-14 w-full flex-col items-start justify-center gap-1 rounded-tile px-3 py-2 text-left transition-colors duration-200 hover:bg-soft"
                  >
                    {text}
                  </button>
                ) : (
                  // RN-32: sem nota e sem o trecho, só resta remover.
                  <div className="flex min-h-14 items-center gap-1 py-2 pl-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">{text}</div>
                    <IconButton
                      icon={DeleteIcon}
                      tone="quiet"
                      title={t.notes.removeHighlight}
                      label={t.notes.removeHighlightOf(quote)}
                      onClick={() => void remove(highlight)}
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
