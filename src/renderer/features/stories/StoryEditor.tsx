import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { StoryDetails, StoryInput } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { type AudioDraft, audioChangeOf, audioNameOf } from '../../components/audio-change'
import { AudioField } from '../../components/AudioField'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Dialog } from '../../components/Dialog'
import { IconButton } from '../../components/IconButton'
import { AddIcon, DeleteIcon, MoveDownIcon, MoveUpIcon, SaveIcon, SplitIcon, TranslationIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { MarkdownText } from '../../components/MarkdownText'
import { SegmentedControl } from '../../components/SegmentedControl'
import { TextArea, TextField } from '../../components/TextField'
import { leaveScreen, useProtectChanges } from '../../components/unsaved-changes'
import { renderPartTexts } from '../notes/render-part-texts'
import { describeLostHighlights, describeSaveFailure } from './messages'
import { PasteTranslationForm } from './PasteTranslationForm'
import { SplitTextForm } from './SplitTextForm'

interface PartDraft {
  /** Só da tela: uma parte nova ainda não tem id. */
  key: number
  id: string | null
  text: string
  /** O áudio já gravado. */
  audio: string | null
  audioDraft: AudioDraft
  /** Vazia se a parte não tem (RN-64). */
  translation: string
  /** O campo da tradução começa recolhido. */
  translationOpen: boolean
}

type Draft = Pick<StoryInput, 'title'> & { audio: AudioDraft; parts: PartDraft[] }

const MODES = ['write', 'preview'] as const

/** Sem texto nem áudio, a parte não pode ser salva. */
const isBlank = ({ text, audio, audioDraft }: PartDraft) => text.trim() === '' && !audioNameOf(audioDraft, audio)

const isUnused = (part: PartDraft) => isBlank(part) && part.translation.trim() === ''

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
  const t = useTexts()
  // Se a história mudar por fora com o editor aberto, salvar precisa falhar: vale a versão inicial.
  const [original] = useState(story)
  const nextKey = useRef(story?.parts.length ?? 1)
  const [draft, setDraft] = useState<Draft>(() => ({
    title: story?.title ?? '',
    audio: undefined,
    parts: (story?.parts ?? [{ id: null, text: '', audio: null, translation: null }]).map((part, key) => ({
      ...part,
      key,
      audioDraft: undefined,
      translation: part.translation ?? '',
      translationOpen: false,
    })),
  }))
  const [dirty, setDirty] = useState(false)
  const [mode, setMode] = useState<(typeof MODES)[number]>('write')
  const [dialog, setDialog] = useState<{ type: 'split' | 'translate' } | { type: 'delete-part'; key: number } | null>(null)
  const [message, setMessage] = useState('')
  const [moved, setMoved] = useState('')
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  const translateRef = useRef<HTMLButtonElement>(null)
  useProtectChanges(dirty)

  const { title, audio, parts } = draft
  const lostHighlightsOf = ({ id }: PartDraft) => {
    const highlights = original?.partHighlights[original.parts.findIndex((part) => part.id === id)]
    return id !== null && highlights ? describeLostHighlights(t, highlights) : ''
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
    translation: '',
    translationOpen: false,
  })
  const focusIn = (key: number, selector: string) =>
    formRef.current?.querySelector<HTMLElement>(`[data-part="${key}"] ${selector}`)?.focus()

  function addPart() {
    const part = newPart('')
    flushSync(() => {
      setMode('write')
      change({ parts: [...parts, part] })
    })
    focusIn(part.key, 'textarea')
  }

  function addSplitParts(texts: string[]) {
    // As partes em branco são as que a tela oferece para começar.
    const kept = parts.filter((part) => !isUnused(part))
    flushSync(() => {
      change({ parts: [...kept, ...texts.map(newPart)] })
      setDialog(null)
    })
    addRef.current?.focus()
  }

  function openTranslation(key: number) {
    // Abrir o campo não é uma mudança.
    flushSync(() =>
      setDraft((current) => ({
        ...current,
        parts: current.parts.map((part) => (part.key === key ? { ...part, translationOpen: true } : part)),
      })),
    )
    focusIn(key, '[data-translation] textarea')
  }

  function applyTranslations(translations: string[]) {
    flushSync(() => {
      setMode('write')
      change({
        parts: parts.map((part, index) => {
          const translation = translations[index]
          return translation === undefined ? part : { ...part, translation, translationOpen: true }
        }),
      })
      setDialog(null)
    })
    translateRef.current?.focus()
  }

  function movePart(index: number, step: -1 | 1) {
    const next = [...parts]
    const [part] = next.splice(index, 1)
    if (!part) return
    next.splice(index + step, 0, part)
    flushSync(() => {
      change({ parts: next })
      setMoved(t.editor.moved(index + step + 1))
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
        parts: parts.map(({ id, text, audioDraft, translation }) => ({
          id,
          text,
          audio: audioChangeOf(audioDraft),
          translation,
        })),
      }
      const result = original
        ? await window.mairu.stories.edit(original, input, textsOf(parts))
        : await window.mairu.stories.create(input)
      if (result.status === 'saved') onSaved(result.id)
      else setMessage(describeSaveFailure(t, result))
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
        <h1 id="story-editor-title" className="flex min-h-14 items-center pb-2">{original ? t.stories.edit : t.stories.new}</h1>
        <Card className="flex flex-col gap-5">
          <TextField
            label={t.editor.title}
            autoFocus
            value={title}
            onChange={(event) => change({ title: event.target.value })}
            aria-invalid={message !== '' && title.trim() === ''}
          />
          <AudioField
            owner={t.audio.storyOwner}
            current={original?.audio ?? null}
            draft={audio}
            onChange={(audio) => change({ audio })}
            onError={setMessage}
          />
        </Card>
        <div className="max-w-80">
          <SegmentedControl
            legend={t.editor.parts}
            name="editor-mode"
            options={MODES}
            labelOf={(mode) => t.editor.modes[mode]}
            value={mode}
            onChange={setMode}
          />
        </div>
        <ol aria-label={t.editor.parts} className="flex flex-col gap-5">
          {parts.map((part, index) => {
            const position = index + 1
            return (
              <li key={part.key} data-part={part.key}>
                <Card aria-labelledby={`draft-${part.key}-title`} className="flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 id={`draft-${part.key}-title`} className="text-base">
                      {t.reading.part(position)}
                    </h2>
                    <div className="flex gap-1">
                      <span data-move="up">
                        <IconButton
                          icon={MoveUpIcon}
                          label={t.editor.moveUp(position)}
                          tone="quiet"
                          disabled={index === 0}
                          onClick={() => movePart(index, -1)}
                        />
                      </span>
                      <span data-move="down">
                        <IconButton
                          icon={MoveDownIcon}
                          label={t.editor.moveDown(position)}
                          tone="quiet"
                          disabled={index === parts.length - 1}
                          onClick={() => movePart(index, 1)}
                        />
                      </span>
                      <IconButton
                        icon={DeleteIcon}
                        label={t.editor.deletePart(position)}
                        tone="quiet"
                        disabled={parts.length === 1}
                        onClick={() =>
                          isUnused(part) && !lostHighlightsOf(part)
                            ? deletePart(part.key)
                            : setDialog({ type: 'delete-part', key: part.key })
                        }
                      />
                    </div>
                  </div>
                  {mode === 'write' ? (
                    <TextArea
                      label={t.editor.partText(position)}
                      grow
                      value={part.text}
                      onChange={(event) => changePart(part.key, { text: event.target.value })}
                      aria-invalid={message !== '' && isBlank(part)}
                    />
                  ) : part.text.trim() ? (
                    <MarkdownText>{part.text}</MarkdownText>
                  ) : (
                    <p className="text-ink-2">{t.editor.noText}</p>
                  )}
                  {mode === 'preview' ? (
                    part.translation.trim() && (
                      <div role="group" aria-label={t.reading.translationOf(position)} className="text-ink-2">
                        <MarkdownText>{part.translation}</MarkdownText>
                      </div>
                    )
                  ) : part.translationOpen ? (
                    <div data-translation>
                      <TextArea
                        label={t.editor.translation(position)}
                        grow
                        value={part.translation}
                        onChange={(event) => changePart(part.key, { translation: event.target.value })}
                      />
                    </div>
                  ) : (
                    <div className="-my-2 -ml-6">
                      <Button
                        variant="quiet"
                        icon={TranslationIcon}
                        aria-label={part.translation ? t.editor.editTranslation(position) : t.editor.addTranslation(position)}
                        onClick={() => openTranslation(part.key)}
                      >
                        {part.translation ? t.editor.editTranslationShort : t.editor.addTranslationShort}
                      </Button>
                    </div>
                  )}
                  <AudioField
                    owner={t.audio.partOwner(position)}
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
          <Button ref={addRef} icon={AddIcon} onClick={addPart}>
            {t.editor.addPart}
          </Button>
          <Button icon={SplitIcon} onClick={() => setDialog({ type: 'split' })}>
            {t.editor.split}
          </Button>
          <Button ref={translateRef} icon={TranslationIcon} onClick={() => setDialog({ type: 'translate' })}>
            {t.editor.pasteTranslation}
          </Button>
        </div>
        <p className="text-caption text-ink-2">{t.editor.markdownHint}</p>
        <p role="status" className="sr-only">
          {moved}
        </p>
        <div className="sticky bottom-26 z-5 flex flex-col gap-3 rounded-card bg-surface p-3 shadow-raised sm:bottom-5">
          <AlertMessage>{message}</AlertMessage>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="primary" icon={original ? SaveIcon : AddIcon} loading={saving}>
              {original ? t.common.save : t.editor.create}
            </Button>
            <Button onClick={() => leaveScreen(onCancel)}>{t.common.cancel}</Button>
          </div>
        </div>
      </form>
      {/* Fora do formulário: o envio de um não pode disparar o do outro. */}
      {dialog?.type === 'split' && (
        <Dialog labelledBy="split-text-title" onClose={() => setDialog(null)}>
          <SplitTextForm onSplit={addSplitParts} onCancel={() => setDialog(null)} />
        </Dialog>
      )}
      {dialog?.type === 'translate' && (
        <Dialog labelledBy="paste-translation-title" wide onClose={() => setDialog(null)}>
          <PasteTranslationForm parts={parts} onApply={applyTranslations} onCancel={() => setDialog(null)} />
        </Dialog>
      )}
      {dialog?.type === 'delete-part' && (
        <Dialog labelledBy="delete-part-title" onClose={() => setDialog(null)}>
          <div className="flex flex-col gap-5">
            <h2 id="delete-part-title">
              {t.editor.deletePartTitle(parts.findIndex(({ key }) => key === dialog.key) + 1)}
            </h2>
            <p>{t.editor.deletePartDescription}</p>
            {partToDelete && partToDelete.translation.trim() && <p>{t.editor.lostTranslation}</p>}
            {lostHighlights && <p>{lostHighlights}</p>}
            <div className="flex flex-wrap gap-3">
              <Button autoFocus onClick={() => setDialog(null)}>
                {t.common.cancel}
              </Button>
              <Button variant="primary" icon={DeleteIcon} onClick={() => deletePart(dialog.key)}>
                {t.common.delete}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
