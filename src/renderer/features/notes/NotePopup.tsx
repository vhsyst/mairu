import { type FormEvent, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { HighlightDetails, SaveNoteOutcome } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { describeBlockedDeletion } from '../../components/failure-messages'
import { IconButton } from '../../components/IconButton'
import { AddIcon, CloseIcon, DeleteIcon, EditIcon, SaveIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { MarkdownText } from '../../components/MarkdownText'
import { TextArea } from '../../components/TextField'
import { leaveScreen, useProtectChanges } from '../../components/unsaved-changes'
import { FloatingBox } from './FloatingBox'
import { describeNoteFailure } from './messages'

/**
 * A nota de um grifo ao lado do trecho (RF-18). Sem `highlight`, ela é de um grifo que só passa a existir
 * ao salvar.
 */
export function NotePopup({
  highlight,
  missing,
  anchor,
  onSave,
  onClose,
  onDeleted,
}: {
  highlight: HighlightDetails | null
  /** O grifo sumiu do vault com o popup aberto. */
  missing: boolean
  anchor: () => DOMRect | null
  /** `revision` é a do grifo ao começar a editar. */
  onSave: (text: string, revision: string | null) => Promise<SaveNoteOutcome>
  /** `outside`: o clique já levou o foco para outro lugar. */
  onClose: (reason: 'done' | 'outside') => void
  onDeleted: () => void
}) {
  const t = useTexts()
  // Se a nota mudar por fora durante a edição, salvar precisa falhar: vale a versão inicial.
  const [editing, setEditing] = useState<{ original: string; revision: string | null } | null>(
    highlight ? null : { original: '', revision: null },
  )
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState('')
  const boxRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const isEditing = editing !== null
  const dirty = isEditing && text !== editing.original
  useProtectChanges(dirty)

  useLayoutEffect(() => {
    const target = isEditing ? textRef.current : boxRef.current
    target?.focus({ preventScroll: true })
  }, [isEditing])

  const closeIfMissing = useEffectEvent(() => onClose('done'))
  useEffect(() => {
    if (missing && !isEditing) closeIfMissing()
  }, [missing, isEditing])

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return
    // Sem isto, o mesmo Esc fecharia a pergunta que ele acabou de abrir.
    event.preventDefault()
    cancel()
  })
  const onPointerDown = useEffectEvent((event: PointerEvent) => {
    const target = event.target as Element
    if (dirty || busy || boxRef.current?.contains(target) || target.closest('dialog')) return
    onClose('outside')
  })
  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => onKeyDown(event)
    const pointerDown = (event: PointerEvent) => onPointerDown(event)
    document.addEventListener('keydown', keyDown)
    document.addEventListener('pointerdown', pointerDown)
    return () => {
      document.removeEventListener('keydown', keyDown)
      document.removeEventListener('pointerdown', pointerDown)
    }
  }, [])

  /** Ao editar um grifo que já existe, volta para a leitura da nota. */
  function cancel() {
    if (busy) return
    leaveScreen(() => {
      setMessage('')
      if (isEditing && highlight) setEditing(null)
      else onClose('done')
    })
  }

  function startEditing({ note, revision }: HighlightDetails) {
    setMessage('')
    setText(note)
    setEditing({ original: note, revision })
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!editing || busy) return
    setBusy(true)
    setMessage('')
    try {
      const outcome = await onSave(text, editing.revision)
      if (outcome.status === 'saved') return onClose('done')
      setMessage(describeNoteFailure(t, outcome))
    } catch {
      setMessage(t.files.saveError)
    }
    setBusy(false)
  }

  async function remove({ id, revision, note }: HighlightDetails) {
    // RN-33: só um grifo com nota pede confirmação.
    if (note) return setConfirming(true)
    setBusy(true)
    setMessage('')
    try {
      const outcome = await window.mairu.notes.delete(id, revision)
      if (outcome.status === 'deleted') return onDeleted()
      setMessage(describeBlockedDeletion(t, outcome))
    } catch {
      setMessage(t.files.deleteError)
    }
    setBusy(false)
  }

  return (
    <>
      <FloatingBox
        ref={boxRef}
        role="dialog"
        aria-label={highlight ? t.notes.highlightOf(highlight.quote) : t.notes.newHighlight}
        tabIndex={-1}
        anchor={anchor}
        prefer="below"
        className="w-65 rounded-note bg-inverse p-4 text-on-inverse outline-none [--focus:var(--on-inverse)]"
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">{highlight ? t.notes.note : t.notes.newHighlight}</p>
            <IconButton icon={CloseIcon} tone="inverse" label={isEditing ? t.common.cancel : t.common.close} onClick={cancel} />
          </div>
          {highlight && !highlight.range && (
            <blockquote className="line-clamp-4 border-l-4 border-line-inverse pl-3 text-sm break-words">
              {highlight.quote}
            </blockquote>
          )}
          {isEditing && (
            <form onSubmit={(event) => void save(event)} className="flex flex-col gap-3">
              <TextArea
                ref={textRef}
                label={t.notes.yourNote}
                grow
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
              <AlertMessage>{message}</AlertMessage>
              <div>
                <Button type="submit" variant="inverse" icon={SaveIcon} loading={busy}>
                  {t.common.save}
                </Button>
              </div>
            </form>
          )}
          {!isEditing && highlight && (
            <>
              {highlight.note ? (
                <MarkdownText>{highlight.note}</MarkdownText>
              ) : (
                <p className="text-on-inverse-2">{t.notes.noNote}</p>
              )}
              <AlertMessage>{message}</AlertMessage>
              <div className="flex gap-3">
                <IconButton
                  icon={highlight.note ? EditIcon : AddIcon}
                  tone="inverse"
                  label={highlight.note ? t.notes.editNote : t.notes.addNote}
                  disabled={busy}
                  onClick={() => startEditing(highlight)}
                />
                <IconButton
                  icon={DeleteIcon}
                  tone="inverse"
                  label={t.notes.removeHighlight}
                  disabled={busy}
                  onClick={() => void remove(highlight)}
                />
              </div>
            </>
          )}
        </div>
      </FloatingBox>
      {confirming && highlight && (
        <DeleteConfirmation
          title={t.notes.removeTitle}
          description={t.notes.removeDescription}
          onConfirm={() => window.mairu.notes.delete(highlight.id, highlight.revision)}
          onDeleted={onDeleted}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  )
}
