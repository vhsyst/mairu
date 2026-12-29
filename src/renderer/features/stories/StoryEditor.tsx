import { ArrowDown, ArrowUp, Plus, Scissors, Trash2 } from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { StoryDetails, StoryInput } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { type AudioDraft, audioChangeOf, audioNameOf } from '../../components/audio-change'
import { AudioField } from '../../components/AudioField'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Dialog } from '../../components/Dialog'
import { SAVE_ERROR } from '../../components/failure-messages'
import { IconButton } from '../../components/IconButton'
import { MarkdownText } from '../../components/MarkdownText'
import { SegmentedControl } from '../../components/SegmentedControl'
import { TextArea, TextField } from '../../components/TextField'
import { leaveScreen, useProtectChanges } from '../../components/unsaved-changes'
import { renderPartTexts } from '../notes/render-part-texts'
import { describeLostHighlights, describeSaveFailure } from './messages'
import { SplitTextForm } from './SplitTextForm'

interface PartDraft {
  /** Só da tela: uma parte nova ainda não tem id. */
  key: number
  id: string | null
  text: string
  /** O áudio já gravado. */
  audio: string | null
  audioDraft: AudioDraft
}

type Draft = Pick<StoryInput, 'title'> & { audio: AudioDraft; parts: PartDraft[] }

const MODES = ['Escrever', 'Prévia'] as const

const isBlank = ({ text, audio, audioDraft }: PartDraft) => text.trim() === '' && !audioNameOf(audioDraft, audio)

const textsOf = (parts: readonly PartDraft[]) =>
  renderPartTexts(parts.flatMap(({ id, text }) => (id === null ? [] : [{ id, text }])))

/** Cria uma história, ou edita `story` como ela estava ao abrir o editor. */
export function StoryEditor({
  story,
  onSaved,
  onCancel,
}: {
  story: StoryDetails | null
  onSaved: (id: string) => void
  onCancel: () => void
}) {
  // Se a história mudar por fora com o editor aberto, salvar precisa falhar: vale a versão inicial.
  const [original] = useState(story)
  const nextKey = useRef(story?.parts.length ?? 1)
  const [draft, setDraft] = useState<Draft>(() => ({
    title: story?.title ?? '',
    audio: undefined,
    parts: (story?.parts ?? [{ id: null, text: '', audio: null }]).map((part, key) => ({
      ...part,
      key,
      audioDraft: undefined,
    })),
  }))
  const [dirty, setDirty] = useState(false)
  const [mode, setMode] = useState<(typeof MODES)[number]>('Escrever')
  const [dialog, setDialog] = useState<{ type: 'split' } | { type: 'delete-part'; key: number } | null>(null)
  const [message, setMessage] = useState('')
  const [moved, setMoved] = useState('')
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  useProtectChanges(dirty)

  const { title, audio, parts } = draft
  const lostHighlightsOf = ({ id }: PartDraft) => {
    const highlights = original?.partHighlights[original.parts.findIndex((part) => part.id === id)]
    return id !== null && highlights ? describeLostHighlights(highlights) : ''
  }
  const markChanged = () => {
    setDirty(true)
    // O aviso era sobre o que estava escrito antes.
    setMessage('')
  }
  const change = (next: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...next }))
    markChanged()
  }
  const changePart = (key: number, next: Partial<PartDraft>) => {
    // A escolha do áudio demora: as partes podem ter mudado desde o clique.
    setDraft((current) => ({
      ...current,
      parts: current.parts.map((part) => (part.key === key ? { ...part, ...next } : part)),
    }))
    markChanged()
  }
  const newPart = (text: string): PartDraft => ({
    key: nextKey.current++,
    id: null,
    text,
    audio: null,
    audioDraft: undefined,
  })
  const focusIn = (key: number, selector: string) =>
    formRef.current?.querySelector<HTMLElement>(`[data-part="${key}"] ${selector}`)?.focus()

  function addPart() {
    const part = newPart('')
    flushSync(() => {
      setMode('Escrever')
      change({ parts: [...parts, part] })
    })
    focusIn(part.key, 'textarea')
  }

  function addSplitParts(texts: string[]) {
    // As partes em branco são as que a tela oferece para começar.
    const kept = parts.filter((part) => !isBlank(part))
    flushSync(() => {
      change({ parts: [...kept, ...texts.map(newPart)] })
      setDialog(null)
    })
    addRef.current?.focus()
  }

  function movePart(index: number, step: -1 | 1) {
    const next = [...parts]
    const [part] = next.splice(index, 1)
    if (!part) return
    next.splice(index + step, 0, part)
    flushSync(() => {
      change({ parts: next })
      setMoved(`Agora é a parte ${index + step + 1}`)
    })
    // Mover o elemento tira o foco dele, e na ponta o botão usado fica desligado.
    const direction = step === -1 ? 'up' : 'down'
    focusIn(part.key, `[data-move="${direction}"] button:enabled`)
    if (!document.activeElement?.closest(`[data-part="${part.key}"]`)) focusIn(part.key, '[data-move] button:enabled')
  }

  function deletePart(key: number) {
    flushSync(() => {
      change({ parts: parts.filter((part) => part.key !== key) })
      setDialog(null)
    })
    addRef.current?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      const input: StoryInput = {
        title,
        audio: audioChangeOf(audio),
        parts: parts.map(({ id, text, audioDraft }) => ({ id, text, audio: audioChangeOf(audioDraft) })),
      }
      const result = original
        ? await window.mairu.stories.edit(original.id, original.revision, input, textsOf(parts))
        : await window.mairu.stories.create(input)
      if (result.status === 'saved') onSaved(result.id)
      else setMessage(describeSaveFailure(result))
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

  const partToDelete = dialog?.type === 'delete-part' && parts.find(({ key }) => key === dialog.key)
  const lostHighlights = partToDelete ? lostHighlightsOf(partToDelete) : ''

  return (
    <>
      <form
        ref={formRef}
        onSubmit={submit}
        onKeyDown={submitWithShortcut}
        aria-labelledby="story-editor-title"
        // A barra de salvar não pode cobrir o campo com foco.
        className="flex flex-col gap-5 [&_:is(button,input,textarea)]:scroll-mb-32"
      >
        <h1 id="story-editor-title">{original ? 'Editar história' : 'Nova história'}</h1>
        <Card className="flex flex-col gap-5">
          <TextField
            label="Título"
            autoFocus
            value={title}
            onChange={(event) => change({ title: event.target.value })}
            aria-invalid={message !== '' && title.trim() === ''}
          />
          <AudioField
            owner="da história"
            current={original?.audio ?? null}
            draft={audio}
            onChange={(audio) => change({ audio })}
            onError={setMessage}
          />
        </Card>
        <div className="max-w-80">
          <SegmentedControl legend="Partes" name="editor-mode" options={MODES} value={mode} onChange={setMode} />
        </div>
        <ol aria-label="Partes" className="flex flex-col gap-4">
          {parts.map((part, index) => {
            const name = `parte ${index + 1}`
            return (
              <li key={part.key} data-part={part.key}>
                <Card aria-labelledby={`draft-${part.key}-title`} className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 id={`draft-${part.key}-title`} className="text-base">
                      Parte {index + 1}
                    </h2>
                    <div className="flex gap-1">
                      <span data-move="up">
                        <IconButton
                          icon={ArrowUp}
                          label={`Subir ${name}`}
                          tone="quiet"
                          disabled={index === 0}
                          onClick={() => movePart(index, -1)}
                        />
                      </span>
                      <span data-move="down">
                        <IconButton
                          icon={ArrowDown}
                          label={`Descer ${name}`}
                          tone="quiet"
                          disabled={index === parts.length - 1}
                          onClick={() => movePart(index, 1)}
                        />
                      </span>
                      <IconButton
                        icon={Trash2}
                        label={`Excluir ${name}`}
                        tone="quiet"
                        disabled={parts.length === 1}
                        onClick={() =>
                          isBlank(part) && !lostHighlightsOf(part)
                            ? deletePart(part.key)
                            : setDialog({ type: 'delete-part', key: part.key })
                        }
                      />
                    </div>
                  </div>
                  {mode === 'Escrever' ? (
                    <TextArea
                      label={`Texto da ${name}`}
                      grow
                      value={part.text}
                      onChange={(event) => changePart(part.key, { text: event.target.value })}
                      aria-invalid={message !== '' && isBlank(part)}
                    />
                  ) : part.text.trim() ? (
                    <MarkdownText>{part.text}</MarkdownText>
                  ) : (
                    <p className="text-ink-2">Sem texto</p>
                  )}
                  <AudioField
                    owner={`da ${name}`}
                    current={part.audio}
                    draft={part.audioDraft}
                    onChange={(audioDraft) => changePart(part.key, { audioDraft })}
                    onError={setMessage}
                  />
                </Card>
              </li>
            )
          })}
        </ol>
        <div className="flex flex-wrap gap-3">
          <Button ref={addRef} icon={Plus} onClick={addPart}>
            Adicionar parte
          </Button>
          <Button icon={Scissors} onClick={() => setDialog({ type: 'split' })}>
            Dividir um texto
          </Button>
        </div>
        <p className="text-caption text-ink-2">Os textos aceitam Markdown. Ctrl + Enter salva.</p>
        <p role="status" className="sr-only">
          {moved}
        </p>
        <div className="sticky bottom-26 z-5 flex flex-col gap-3 rounded-card bg-surface p-3 shadow-raised sm:bottom-5">
          <AlertMessage>{message}</AlertMessage>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="primary" loading={saving}>
              {original ? 'Salvar' : 'Criar história'}
            </Button>
            <Button onClick={() => leaveScreen(onCancel)}>Cancelar</Button>
          </div>
        </div>
      </form>
      {/* Fora do formulário: o envio de um não pode disparar o do outro. */}
      {dialog?.type === 'split' && (
        <Dialog labelledBy="split-text-title" onClose={() => setDialog(null)}>
          <SplitTextForm onSplit={addSplitParts} onCancel={() => setDialog(null)} />
        </Dialog>
      )}
      {dialog?.type === 'delete-part' && (
        <Dialog labelledBy="delete-part-title" onClose={() => setDialog(null)}>
          <div className="flex flex-col gap-5">
            <h2 id="delete-part-title">
              Excluir a parte {parts.findIndex(({ key }) => key === dialog.key) + 1}?
            </h2>
            <p>O texto dela sai do editor. A história só muda quando você salvar.</p>
            {lostHighlights && <p>{lostHighlights}</p>}
            <div className="flex flex-wrap gap-3">
              <Button autoFocus onClick={() => setDialog(null)}>
                Cancelar
              </Button>
              <Button variant="primary" onClick={() => deletePart(dialog.key)}>
                Excluir
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
