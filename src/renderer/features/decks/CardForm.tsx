import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react'
import type { CardAudioChange, CardDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { type AudioDraft, audioChangeOf, audioNameOf } from '../../components/audio-change'
import { AudioField } from '../../components/AudioField'
import { Button } from '../../components/Button'
import { AddIcon, SaveIcon, SplitIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { TextArea } from '../../components/TextField'
import { type ClipDraft, clipOf, isClipValid } from './clip-draft'
import { ClipEditor } from './ClipEditor'
import { describeSaveFailure } from './messages'

/** Cria cards em sequência no deck, ou edita `card` como ele estava ao abrir o formulário. */
export function CardForm({
  deckId = '',
  card,
  onCreated,
  onClose,
}: {
  onClose: () => void
  /** A cada card criado. O formulário continua aberto, para o próximo. */
  onCreated?: () => void
  /** O deck só é preciso para criar. */
} & ({ deckId: string; card: CardDetails | null } | { deckId?: undefined; card: CardDetails })) {
  const t = useTexts()
  const formRef = useRef<HTMLFormElement>(null)
  const frontRef = useRef<HTMLTextAreaElement>(null)
  // Se o card mudar por fora com o formulário aberto, salvar precisa falhar: vale a versão inicial.
  const [original] = useState(card)
  const [front, setFront] = useState(card?.front ?? '')
  const [back, setBack] = useState(card?.back ?? '')
  const [chosen, setChosen] = useState<AudioDraft>()
  /** O áudio do vault escolhido ou marcado agora. `null` se vale `chosen`. */
  const [picked, setPicked] = useState<ClipDraft | null>(null)
  const [duration, setDuration] = useState(0)
  const [marking, setMarking] = useState(card !== null && (card.clip !== null || card.clipIgnored))
  const [message, setMessage] = useState('')
  const [created, setCreated] = useState(0)
  const [saving, setSaving] = useState(false)

  const cardAudio = original?.audio ?? null
  const currentAudio = picked?.path ?? cardAudio
  const audioDraft = picked ? undefined : chosen
  const audio = audioNameOf(audioDraft, currentAudio)
  const untouched = !picked && chosen === undefined
  /** O que o editor do trecho mostra: o que foi marcado agora ou o que está gravado. */
  const clipDraft =
    picked ??
    (untouched && cardAudio
      ? { path: cardAudio, start: original?.clip?.start ?? null, end: original?.clip?.end ?? null }
      : null)
  const storedClip = (untouched && original?.clip) || null

  function audioChange(): CardAudioChange {
    return picked ? { type: 'use', path: picked.path, clip: clipOf(picked, duration) } : audioChangeOf(chosen)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    const clip = picked && clipOf(picked, duration)
    if (clip && !isClipValid(clip, duration)) return setMessage(t.decks.refusals['invalid-clip'])
    setSaving(true)
    setMessage('')
    try {
      const text = { front, back }
      const result = original
        ? await window.mairu.cards.edit(original.id, original.revision, text, audioChange())
        : await window.mairu.cards.create(deckId, text, audioChange())
      if (result.status !== 'saved') return setMessage(describeSaveFailure(t, result))
      if (original) return onClose()
      setFront('')
      setBack('')
      setChosen(undefined)
      setPicked(null)
      setCreated((count) => count + 1)
      onCreated?.()
      frontRef.current?.focus()
    } catch {
      setMessage(t.files.saveError)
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
      className="flex flex-col gap-5"
      aria-labelledby="card-form-title"
    >
      <h2 id="card-form-title">
        {original ? t.cards.edit : t.cards.new}
      </h2>
      <TextArea
        ref={frontRef}
        label={t.review.front}
        autoFocus
        value={front}
        onChange={(event) => setFront(event.target.value)}
        aria-invalid={message !== '' && front.trim() === '' && !audio}
      />
      <TextArea label={t.review.back} value={back} onChange={(event) => setBack(event.target.value)} />
      <AudioField
        current={currentAudio}
        draft={audioDraft}
        onChange={(draft) => {
          setChosen(draft)
          setPicked(null)
          // O aviso podia ser sobre o arquivo anterior.
          setMessage('')
        }}
        onError={setMessage}
      />
      <div className="flex flex-col gap-3">
        <div>
          <Button variant="quiet" icon={SplitIcon} aria-expanded={marking} onClick={() => setMarking(!marking)}>
            {t.clip.use}
          </Button>
        </div>
        {marking && (
          <ClipEditor
            owner={original ? { type: 'card', id: original.id } : { type: 'deck', id: deckId }}
            cardAudio={cardAudio}
            draft={clipDraft}
            duration={duration}
            // Só o player conhece a duração: um trecho gravado pode passar do fim do arquivo.
            ignored={
              untouched && ((original?.clipIgnored ?? false) || (storedClip !== null && !isClipValid(storedClip, duration)))
            }
            unsavedFile={!picked && !!chosen}
            onChange={(draft) => {
              if (draft.path !== clipDraft?.path) setDuration(0)
              setPicked(draft)
              setMessage('')
            }}
            onDuration={setDuration}
          />
        )}
      </div>
      <AlertMessage>{message}</AlertMessage>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" icon={original ? SaveIcon : AddIcon} loading={saving}>
          {original ? t.common.save : t.cards.create}
        </Button>
        <Button onClick={onClose}>{created > 0 ? t.common.close : t.common.cancel}</Button>
        <p role="status" className="text-caption text-ink-2">
          {created > 0 && t.cards.created(created)}
        </p>
      </div>
      <p className="text-caption text-ink-2">{t.common.markdownHint}</p>
    </form>
  )
}
