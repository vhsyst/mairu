import { type FormEvent, useState } from 'react'
import type { DeckDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Checkbox } from '../../components/Checkbox'
import { AddIcon, SaveIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { TextArea, TextField } from '../../components/TextField'
import { useVaultData } from '../vaults/use-vault-data'
import { describeSaveFailure } from './messages'

const loadStories = () => window.mairu.stories.list()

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
  const t = useTexts()
  // Se o deck mudar por fora com o formulário aberto, salvar precisa falhar: vale a versão inicial.
  const [original] = useState(deck)
  const [name, setName] = useState(deck?.name ?? '')
  const [description, setDescription] = useState(deck?.description ?? '')
  /** Inclui os ids de histórias que não existem, para a ligação não se perder ao salvar. */
  const [linked, setLinked] = useState(deck?.storyIds ?? [])
  const stories = useVaultData(loadStories)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      const input = { name, description, stories: linked }
      const result = original
        ? await window.mairu.decks.edit(original.id, original.revision, input)
        : await window.mairu.decks.create(input)
      if (result.status === 'saved') onSaved(result.id)
      else setMessage(describeSaveFailure(t, result))
    } catch {
      setMessage(t.files.saveError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" aria-labelledby="deck-form-title">
      <h2 id="deck-form-title">
        {original ? t.decks.edit : t.decks.new}
      </h2>
      <TextField
        label={t.common.name}
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-invalid={message !== '' && name.trim() === ''}
      />
      <TextArea
        label={t.decks.description}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      {stories.status === 'failed' && <AlertMessage>{t.stories.loadError}</AlertMessage>}
      {stories.status === 'ready' && stories.data.length > 0 && (
        <fieldset className="flex min-w-0 flex-col">
          <legend className="mb-2 text-sm font-semibold">{t.decks.linkedStories}</legend>
          {/* A borda fica por fora, para a barra de rolagem não passar dos cantos. */}
          <div className="overflow-hidden rounded-note border-[1.5px] border-line-strong">
            <ul className="flex max-h-52 flex-col overflow-y-auto px-5 py-2 wrap-anywhere">
              {stories.data.map(({ id, title }) => (
                <li key={id}>
                  <Checkbox
                    label={title}
                    checked={linked.includes(id)}
                    onChange={(checked) =>
                      setLinked((ids) => (checked ? [...ids, id] : ids.filter((other) => other !== id)))
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
        </fieldset>
      )}
      <AlertMessage>{message}</AlertMessage>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" icon={original ? SaveIcon : AddIcon} loading={saving}>
          {original ? t.common.save : t.common.create}
        </Button>
        <Button onClick={onCancel}>{t.common.cancel}</Button>
      </div>
    </form>
  )
}
