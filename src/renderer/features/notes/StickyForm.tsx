import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SaveNoteOutcome } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { SaveIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { TextArea } from '../../components/TextField'
import { leaveScreen, useProtectChanges } from '../../components/unsaved-changes'
import { describeNoteFailure } from './messages'

export function StickyForm({
  original,
  onSave,
  onSaved,
  onCancel,
  onDraftChange,
}: {
  /** Vazio em um post-it novo. */
  original: string
  onSave: (text: string) => Promise<SaveNoteOutcome>
  onSaved: () => void
  onCancel: () => void
  /** Se há um texto não salvo. Precisa ser estável. */
  onDraftChange: (dirty: boolean) => void
}) {
  const t = useTexts()
  const [text, setText] = useState(original)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const textRef = useRef<HTMLTextAreaElement>(null)
  const dirty = text !== original
  useProtectChanges(dirty)

  useLayoutEffect(() => textRef.current?.focus(), [])
  useEffect(() => {
    onDraftChange(dirty)
    return () => onDraftChange(false)
  }, [dirty, onDraftChange])

  function cancel() {
    if (!busy) leaveScreen(onCancel)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      const outcome = await onSave(text)
      if (outcome.status === 'saved') return onSaved()
      setMessage(describeNoteFailure(t, outcome))
    } catch {
      setMessage(t.files.saveError)
    }
    setBusy(false)
  }

  return (
    <form
      onSubmit={(event) => void save(event)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        // Sem isto, o mesmo Esc fecharia a pergunta que ele acabou de abrir.
        event.preventDefault()
        cancel()
      }}
      className="flex flex-col gap-3"
    >
      <TextArea
        ref={textRef}
        label={t.notes.yourSticky}
        grow
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <AlertMessage>{message}</AlertMessage>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" icon={SaveIcon} loading={busy}>
          {t.common.save}
        </Button>
        <Button variant="quiet" disabled={busy} onClick={cancel}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  )
}
