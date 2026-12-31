import { useState } from 'react'
import type { DeleteOutcome } from '../../shared/ipc'
import { AlertMessage } from './AlertMessage'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { describeBlockedDeletion } from './failure-messages'
import { DeleteIcon } from './icons'
import { useTexts } from './language-store'

export function DeleteConfirmation({
  title,
  description,
  onConfirm,
  onDeleted,
  onCancel,
}: {
  title: string
  description: string
  onConfirm: () => Promise<DeleteOutcome>
  onDeleted: () => void
  onCancel: () => void
}) {
  const t = useTexts()
  const [message, setMessage] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function confirm() {
    setDeleting(true)
    setMessage('')
    try {
      const result = await onConfirm()
      if (result.status === 'deleted') onDeleted()
      else setMessage(describeBlockedDeletion(t, result))
    } catch {
      setMessage(t.files.deleteError)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog labelledBy="delete-title" onClose={onCancel}>
      <div className="flex flex-col gap-5">
        <h2 id="delete-title" className="break-words">
          {title}
        </h2>
        <p>{description}</p>
        <AlertMessage>{message}</AlertMessage>
        <div className="flex flex-wrap gap-3">
          {/* O foco começa em Cancelar, para um Enter distraído não excluir nada. */}
          <Button autoFocus onClick={onCancel}>
            {t.common.cancel}
          </Button>
          <Button variant="primary" icon={DeleteIcon} loading={deleting} onClick={confirm}>
            {t.common.delete}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
