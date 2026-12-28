import { type FormEvent, useState } from 'react'
import type { SessionDetails } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { SAVE_ERROR } from '../../components/failure-messages'
import { TextArea, TextField } from '../../components/TextField'
import { describeSaveFailure } from './messages'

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
  // Se a sessão mudar por fora com o formulário aberto, salvar precisa falhar: vale a versão inicial.
  const [original] = useState(session)
  const [title, setTitle] = useState(session?.title ?? '')
  const [link, setLink] = useState(session?.link ?? '')
  const [minutes, setMinutes] = useState(session ? String(session.minutes) : '')
  const [comprehension, setComprehension] = useState(session?.comprehension ?? 0)
  const [date, setDate] = useState(session?.date ?? today)
  const [notes, setNotes] = useState(session?.notes ?? '')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      const input = { title, link, minutes: Number(minutes), comprehension, date, notes }
      const result = original
        ? await window.mairu.listening.edit(original.id, original.revision, input)
        : await window.mairu.listening.create(input)
      if (result.status === 'saved') onClose()
      else setMessage(describeSaveFailure(result))
    } catch {
      setMessage(SAVE_ERROR)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog labelledBy="session-form-title" onClose={onClose}>
      {/* `noValidate`: os avisos são os do app, em português e lidos pelo leitor de tela. */}
      <form noValidate onSubmit={submit} className="flex flex-col gap-4" aria-labelledby="session-form-title">
        <h2 id="session-form-title" className="text-xl font-semibold">
          {original ? 'Editar sessão de MAR' : 'Registrar sessão de MAR'}
        </h2>
        <TextField label="Título" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} />
        <TextField
          label="Link"
          type="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Duração (minutos)"
            type="number"
            min={1}
            step={1}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
          />
          <TextField
            label="Data"
            type="date"
            max={today}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend>Compreensão, de 1 (quase nada) a 5 (quase tudo)</legend>
          <div className="flex flex-wrap gap-2">
            {LEVELS.map((level) => (
              <label
                key={level}
                className="flex items-center gap-2 rounded border border-stone-500 bg-white px-3 py-2 has-checked:border-stone-900 has-checked:font-semibold"
              >
                <input
                  type="radio"
                  name="comprehension"
                  value={level}
                  checked={comprehension === level}
                  onChange={() => setComprehension(level)}
                  className="accent-stone-900"
                />
                {level}
              </label>
            ))}
          </div>
        </fieldset>
        <TextArea
          label="O que ficou na cabeça (opcional)"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        <p role="alert" className="break-words text-red-800 empty:hidden">
          {message}
        </p>
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={saving}>
            {original ? 'Salvar' : 'Registrar'}
          </Button>
          <Button onClick={onClose}>Cancelar</Button>
        </div>
      </form>
    </Dialog>
  )
}
