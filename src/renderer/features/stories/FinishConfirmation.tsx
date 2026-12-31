import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { FinishIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'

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
  const t = useTexts()
  return (
    <Dialog labelledBy="finish-title" onClose={onCancel}>
      <div className="flex flex-col gap-5">
        <h2 id="finish-title">{t.reading.finishTitle}</h2>
        <p>{t.stories.unread(unread)}</p>
        <div className="flex flex-wrap gap-3">
          <Button autoFocus onClick={onCancel}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" icon={FinishIcon} onClick={onConfirm}>
            {t.reading.finish}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
