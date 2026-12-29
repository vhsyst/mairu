import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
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
  return (
    <FloatingBox
      role="group"
      aria-label="Texto selecionado"
      anchor={anchor}
      prefer="above"
      // O clique não pode desfazer a seleção.
      onMouseDown={(event) => event.preventDefault()}
      className="w-max rounded-card bg-surface p-2 text-ink"
    >
      <div className="flex gap-1">
        <Button variant="primary" loading={saving} onClick={onHighlight}>
          Grifar
        </Button>
        <Button variant="quiet" disabled={saving} onClick={onAnnotate}>
          Grifar e anotar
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
