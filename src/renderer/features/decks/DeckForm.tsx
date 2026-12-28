import { type FormEvent, useState } from 'react'
import type { DeckDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { SAVE_ERROR } from '../../components/failure-messages'
import { TextArea, TextField } from '../../components/TextField'
import { describeSaveFailure } from './messages'

/** Cria um deck, ou edita `deck` como ele estava ao abrir o formulário. */
export function DeckForm({
  deck,
  onSaved,
  onCancel,
}: {
  deck: DeckDetails | null
  onSaved: (id: string) => void
  onCancel: () => void
}) {
  // Se o deck mudar por fora com o formulário aberto, salvar precisa falhar: vale a versão inicial.
  const [original] = useState(deck)
  const [name, setName] = useState(deck?.name ?? '')
  const [description, setDescription] = useState(deck?.description ?? '')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      const text = { name, description }
      const result = original
        ? await window.mairu.decks.edit(original.id, original.revision, text)
        : await window.mairu.decks.create(text)
      if (result.status === 'saved') onSaved(result.id)
      else setMessage(describeSaveFailure(result))
    } catch {
      setMessage(SAVE_ERROR)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" aria-labelledby="deck-form-title">
      <h2 id="deck-form-title">
        {original ? 'Editar deck' : 'Novo deck'}
      </h2>
      <TextField
        label="Nome"
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-invalid={message !== '' && name.trim() === ''}
      />
      <TextArea
        label="Descrição (opcional)"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <AlertMessage>{message}</AlertMessage>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" loading={saving}>
          {original ? 'Salvar' : 'Criar'}
        </Button>
        <Button onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  )
}
