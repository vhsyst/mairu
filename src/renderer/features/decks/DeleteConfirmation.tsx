import { useState } from 'react'
import type { DeleteOutcome } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { DELETE_ERROR, describeDeleteFailure } from './messages'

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
  const [message, setMessage] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function confirm() {
    setDeleting(true)
    setMessage('')
    try {
      const result = await onConfirm()
      if (result.status === 'deleted') onDeleted()
      else setMessage(describeDeleteFailure(result))
    } catch {
      setMessage(DELETE_ERROR)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog labelledBy="delete-title" onClose={onCancel}>
      <div className="flex flex-col gap-4">
        <h2 id="delete-title" className="text-xl font-semibold break-words">
          {title}
        </h2>
        <p>{description}</p>
        <p role="alert" className="break-words text-red-800 empty:hidden">
          {message}
        </p>
        <div className="flex gap-2">
          {/* O foco começa em Cancelar, para um Enter distraído não excluir nada. */}
          <Button autoFocus onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={deleting} onClick={confirm}>
            Excluir
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
