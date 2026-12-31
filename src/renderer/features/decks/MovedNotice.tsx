import { useEffect, useId, useRef, useState } from 'react'
import type { CardDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { describeBlockedMove } from '../../components/failure-messages'
import { IconButton } from '../../components/IconButton'
import { CloseIcon, UndoIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'

/** "Movido para X", à vista no fim da janela. Não some sozinho, para dar tempo de desfazer. */
export function MovedNotice({
  card,
  from,
  deckName,
  onClose,
}: {
  card: CardDetails
  /** O deck de onde o card saiu. */
  from: string
  deckName: string
  onClose: () => void
}) {
  const t = useTexts()
  const textId = useId()
  const undoRef = useRef<HTMLButtonElement>(null)
  const [message, setMessage] = useState('')
  const [undoing, setUndoing] = useState(false)

  // O botão que tinha o foco saiu da tela com o card. Sem rolar, para não perder o lugar na lista.
  useEffect(() => undoRef.current?.focus({ preventScroll: true }), [])

  async function undo() {
    setUndoing(true)
    setMessage('')
    try {
      const outcome = await window.mairu.cards.move(card.id, card.revision, from)
      if (outcome.status === 'moved') return onClose()
      setMessage(describeBlockedMove(t, outcome))
    } catch {
      setMessage(t.files.moveError)
    }
    setUndoing(false)
  }

  return (
    <div className="sticky bottom-26 z-5 flex flex-col gap-2 rounded-card bg-surface p-3 shadow-raised inset-ring inset-ring-raise sm:bottom-5">
      <AlertMessage>{message}</AlertMessage>
      <div className="flex items-center gap-3">
        <p id={textId} className="min-w-0 flex-1 pl-2 font-semibold break-words">
          {t.cards.moved(deckName)}
        </p>
        <Button ref={undoRef} variant="quiet" icon={UndoIcon} loading={undoing} aria-describedby={textId} onClick={undo}>
          {t.cards.undoMove}
        </Button>
        <IconButton icon={CloseIcon} tone="quiet" label={t.common.close} onClick={onClose} />
      </div>
    </div>
  )
}
