import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react'
import type { AudioChange, CardDetails, ChosenAudio } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { SAVE_ERROR } from '../../components/failure-messages'
import { TextArea } from '../../components/TextField'
import { audioName, describeSaveFailure } from './messages'

/** Cria cards em sequência no deck, ou edita `card` como ele estava ao abrir o formulário. */
export function CardForm({
  deckId,
  card,
  onClose,
}: {
  deckId: string
  card: CardDetails | null
  onClose: () => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const chooseAudioRef = useRef<HTMLButtonElement>(null)
  const frontRef = useRef<HTMLTextAreaElement>(null)
  // Se o card mudar por fora com o formulário aberto, salvar precisa falhar: vale a versão inicial.
  const [original] = useState(card)
  const [front, setFront] = useState(card?.front ?? '')
  const [back, setBack] = useState(card?.back ?? '')
  /** O áudio escolhido agora, `null` se foi removido, ou `undefined` se nada mudou. */
  const [chosen, setChosen] = useState<ChosenAudio | null>()
  const [message, setMessage] = useState('')
  const [created, setCreated] = useState(0)
  const [saving, setSaving] = useState(false)

  const currentAudio = original?.audio ? audioName(original.audio) : null
  const audio = chosen === undefined ? currentAudio : (chosen?.name ?? null)

  async function chooseAudio() {
    try {
      const result = await window.mairu.cards.chooseAudio()
      if (result) setChosen(result)
    } catch {
      setMessage('Não foi possível escolher o áudio.')
    }
  }

  function removeAudio() {
    setChosen(null)
    // O botão que tinha o foco sai da tela.
    chooseAudioRef.current?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      const text = { front, back }
      const result = original
        ? await window.mairu.cards.edit(original.id, original.revision, text, changeOf(chosen))
        : await window.mairu.cards.create(deckId, text, chosen?.id ?? null)
      if (result.status !== 'saved') return setMessage(describeSaveFailure(result))
      if (original) return onClose()
      setFront('')
      setBack('')
      setChosen(undefined)
      setCreated((count) => count + 1)
      frontRef.current?.focus()
    } catch {
      setMessage(SAVE_ERROR)
    } finally {
      setSaving(false)
    }
  }

  function submitWithShortcut(event: KeyboardEvent) {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    formRef.current?.requestSubmit()
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onKeyDown={submitWithShortcut}
      className="flex flex-col gap-4"
      aria-labelledby="card-form-title"
    >
      <h2 id="card-form-title" className="text-xl font-semibold">
        {original ? 'Editar card' : 'Novo card'}
      </h2>
      <TextArea
        ref={frontRef}
        label="Frente"
        autoFocus
        value={front}
        onChange={(event) => setFront(event.target.value)}
      />
      <TextArea label="Verso" value={back} onChange={(event) => setBack(event.target.value)} />
      <div role="group" aria-label="Áudio" className="flex flex-col items-start gap-2">
        <p className="text-sm break-all text-stone-600">{audio ? `Áudio: ${audio}` : 'Sem áudio (opcional)'}</p>
        <div className="flex flex-wrap gap-2">
          <Button ref={chooseAudioRef} onClick={chooseAudio}>
            {audio ? 'Trocar áudio' : 'Escolher áudio'}
          </Button>
          {audio && <Button onClick={removeAudio}>Remover áudio</Button>}
        </div>
      </div>
      <p role="alert" className="break-words text-red-800 empty:hidden">
        {message}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="primary" disabled={saving}>
          {original ? 'Salvar' : 'Criar card'}
        </Button>
        <Button onClick={onClose}>{created > 0 ? 'Fechar' : 'Cancelar'}</Button>
        <p role="status" className="text-sm text-stone-600">
          {created > 0 && (created === 1 ? '1 card criado' : `${created} cards criados`)}
        </p>
      </div>
      <p className="text-sm text-stone-600">Aceita Markdown. Ctrl + Enter salva.</p>
    </form>
  )
}

function changeOf(chosen: ChosenAudio | null | undefined): AudioChange {
  if (chosen === undefined) return { type: 'keep' }
  return chosen === null ? { type: 'remove' } : { type: 'replace', chosenId: chosen.id }
}
