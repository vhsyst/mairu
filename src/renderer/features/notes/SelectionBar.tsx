import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { AnnotateIcon, HighlightIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { FloatingBox } from './FloatingBox'

/** O que fazer com o texto selecionado (RF-16, RF-17). */
export function SelectionBar({
  anchor,
  saving,
  message,
  onHighlight,
  onAnnotate,
}: {
  anchor: () => DOMRect | null
  saving: boolean
  message: string
  onHighlight: () => void
  onAnnotate: () => void
}) {
  const t = useTexts()
  return (
    <FloatingBox
      role="group"
      aria-label={t.notes.selection}
      anchor={anchor}
      prefer="above"
      // O clique não pode desfazer a seleção.
      onMouseDown={(event) => event.preventDefault()}
      className="w-max rounded-card bg-surface p-2 text-ink"
    >
      <div className="flex gap-1">
        <Button variant="primary" icon={HighlightIcon} loading={saving} onClick={onHighlight}>
          {t.notes.highlight}
        </Button>
        <Button variant="quiet" icon={AnnotateIcon} disabled={saving} onClick={onAnnotate}>
          {t.notes.annotate}
        </Button>
      </div>
      {message && (
        <div className="max-w-72 p-3">
          <AlertMessage>{message}</AlertMessage>
        </div>
      )}
    </FloatingBox>
  )
}
