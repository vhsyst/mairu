import type { Ref } from 'react'
import type { HighlightDetails } from '../../../shared/ipc'
import { describePlace } from './messages'

/** O caminho até os grifos para quem usa o teclado ou o leitor de tela: a pintura não é um elemento. */
export function HighlightList({
  highlights,
  partIds,
  ref,
  onOpen,
}: {
  highlights: readonly HighlightDetails[]
  /** Na ordem de leitura. */
  partIds: readonly (string | null)[]
  /** Recebe o foco quando o grifo aberto é removido. */
  ref: Ref<HTMLElement>
  onOpen: (highlight: HighlightDetails, opener: HTMLElement) => void
}) {
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby="highlights-title"
      className="flex min-w-0 flex-col gap-3 rounded-card bg-surface p-3 shadow-rest outline-none lg:sticky lg:top-5 lg:max-h-[calc(100vh-2.5rem)] lg:overflow-y-auto"
    >
      <h2 id="highlights-title" className="px-3 pt-2">
        Grifos
      </h2>
      {highlights.length === 0 ? (
        <p className="px-3 pb-2 text-sm text-ink-2">Selecione um trecho do texto para grifar.</p>
      ) : (
        <ul aria-labelledby="highlights-title" className="flex flex-col gap-1">
          {highlights.map((highlight) => (
            <li key={highlight.id} className="min-w-0">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={(event) => onOpen(highlight, event.currentTarget)}
                className="flex min-h-14 w-full flex-col items-start justify-center gap-1 rounded-tile px-3 py-2 text-left transition-colors duration-200 hover:bg-soft"
              >
                <span className="line-clamp-2 max-w-full font-semibold break-words">
                  <span className={highlight.range ? 'bg-mark text-on-mark' : ''}>{highlight.quote}</span>
                </span>
                <span className="text-caption text-ink-2">
                  {describePlace(highlight, partIds.indexOf(highlight.partId))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
