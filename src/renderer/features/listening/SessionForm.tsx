import { type FormEvent, useState } from 'react'
import type { SessionDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { SaveIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { SegmentedControl } from '../../components/SegmentedControl'
import { TextArea, TextField } from '../../components/TextField'
import { describeSaveFailure, invalidFields, type SessionField } from './messages'

const LEVELS = [1, 2, 3, 4, 5]

/** Registra uma sessão de MAR, ou edita `session` como ela estava ao abrir o formulário. */
export function SessionForm({
  session,
  today,
  onClose,
}: {
  session: SessionDetails | null
  /** O dia de estudo atual (RN-38). */
  today: string
  onClose: () => void
}) {
  const t = useTexts()
  // Se a sessão mudar por fora com o formulário aberto, salvar precisa falhar: vale a versão inicial.
  const [original] = useState(session)
  const [title, setTitle] = useState(session?.title ?? '')
  const [link, setLink] = useState(session?.link ?? '')
  const [minutes, setMinutes] = useState(session ? String(session.minutes) : '')
  const [comprehension, setComprehension] = useState(session?.comprehension ?? 0)
  const [date, setDate] = useState(session?.date ?? today)
  const [notes, setNotes] = useState(session?.notes ?? '')
  const [message, setMessage] = useState('')
  const [invalid, setInvalid] = useState<SessionField[]>([])
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage('')
    setInvalid([])
    try {
      const input = { title, link, minutes: Number(minutes), comprehension, date, notes }
      const result = original
        ? await window.mairu.listening.edit(original.id, original.revision, input)
        : await window.mairu.listening.create(input)
      if (result.status === 'saved') return onClose()
      setMessage(describeSaveFailure(t, result))
      setInvalid(invalidFields(result))
    } catch {
      setMessage(t.files.saveError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog labelledBy="session-form-title" onClose={onClose}>
      {/* `noValidate`: os avisos são os do app, no idioma dele e lidos pelo leitor de tela. */}
      <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-labelledby="session-form-title">
        <h2 id="session-form-title">
          {original ? t.listening.edit : t.listening.register}
        </h2>
        <TextField
          label={t.listening.fields.title}
          autoFocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={invalid.includes('title')}
        />
        <TextField
          label={t.listening.fields.link}
          type="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          aria-invalid={invalid.includes('link')}
        />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label={t.listening.fields.minutes}
            type="number"
            min={1}
            step={1}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            aria-invalid={invalid.includes('minutes')}
          />
          <TextField
            label={t.listening.fields.date}
            type="date"
            max={today}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={invalid.includes('date')}
          />
        </div>
        <SegmentedControl
          legend={t.listening.fields.comprehension}
          name="comprehension"
          options={LEVELS}
          value={comprehension || null}
          onChange={setComprehension}
        />
        <TextArea
          label={t.listening.fields.notes}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        <AlertMessage>{message}</AlertMessage>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" icon={SaveIcon} loading={saving}>
            {original ? t.common.save : t.listening.confirm}
          </Button>
          <Button onClick={onClose}>{t.common.cancel}</Button>
        </div>
      </form>
    </Dialog>
  )
}
