import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { describeUnread } from './messages'

/** RN-04: concluir com partes por ler pede confirmação. */
export function FinishConfirmation({
  unread,
  onConfirm,
  onCancel,
}: {
  unread: number
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Dialog labelledBy="finish-title" onClose={onCancel}>
      <div className="flex flex-col gap-5">
        <h2 id="finish-title">Concluir sem ler tudo?</h2>
        <p>{describeUnread(unread)}</p>
        <div className="flex flex-wrap gap-3">
          <Button autoFocus onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={onConfirm}>
            Concluir
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
