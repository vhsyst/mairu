import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { StoryDetails, StoryStatusChange, StudyStoryOutcome } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { pausePlayback, replayAudio } from '../../components/audio-playback'
import { AudioPlayer } from '../../components/AudioPlayer'
import { Button } from '../../components/Button'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { IconButton } from '../../components/IconButton'
import {
  BackIcon,
  DeleteIcon,
  EditIcon,
  FinishIcon,
  LargerFontIcon,
  NotesIcon,
  ReopenIcon,
  RereadIcon,
  SmallerFontIcon,
  TranslationIcon,
} from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { MoreMenu } from '../../components/MoreMenu'
import { useShortcuts } from '../../components/shortcuts'
import { Tag } from '../../components/Tag'
import { leaveScreen } from '../../components/unsaved-changes'
import { HighlightedStory } from '../notes/HighlightedStory'
import { useNotesVisibility } from '../notes/use-notes-visibility'
import { useVaultData } from '../vaults/use-vault-data'
import { FinishConfirmation } from './FinishConfirmation'
import { describeStudyFailure } from './messages'
import { LinkedDecks } from './LinkedDecks'
import { StoryPartCard } from './StoryPartCard'
import { StoryProgress } from './StoryProgress'
import { useFontSize } from './use-font-size'

/** Onde a ação foi pedida: no topo, no fim ou na parte dessa posição. O aviso de falha aparece ali. */
type Place = 'top' | 'end' | number

const CHANGED: StudyStoryOutcome = { status: 'changed-outside' }

const countUnread = ({ read }: StoryDetails) => read.filter((isRead) => !isRead).length

/** A leitura: o player geral, um card por parte e o progresso. */
export function StoryScreen({
  id,
  initialScroll,
  initialNoteId = null,
  initialTranslatedPart,
  onClose,
  onEdit,
  onOpenDeck,
  onBrowse,
}: {
  id: string
  /** Ao voltar da edição, a altura em que a página estava (RN-60). */
  initialScroll?: number | undefined
  /** Uma nota achada na busca. A coluna de notas já começa à vista. */
  initialNoteId?: string | null | undefined
  /** A posição de uma tradução achada na busca. Ela já começa à vista. */
  initialTranslatedPart?: number | undefined
  onClose: () => void
  onEdit: (story: StoryDetails) => void
  onOpenDeck: (id: string) => void
  /** Folhear os cards de um deck ligado. */
  onBrowse: (deckId: string) => void
}) {
  const t = useTexts()
  const load = useCallback(() => window.mairu.stories.show(id), [id])
  const result = useVaultData(load)
  const story = result.status === 'ready' ? result.data : null
  const { fontSize, failed: fontFailed, change: changeFont } = useFontSize()
  const notes = useNotesVisibility(initialNoteId !== null)
  /** As partes com a tradução à vista, pelo id. Toda história abre sem nenhuma (RN-65). */
  const [translated, setTranslated] = useState<ReadonlySet<string> | null>(null)
  const [stickyDraft, setStickyDraft] = useState(false)
  const [dialog, setDialog] = useState<{ type: 'delete' | 'finish'; story: StoryDetails } | null>(null)
  const [failure, setFailure] = useState<{ place: Place; message: string } | null>(null)
  /** Uma ação por vez: um clique rápido espera a gravação anterior, em vez de se perder. */
  const queueRef = useRef(Promise.resolve())
  const currentPartRef = useRef<HTMLElement>(null)
  const endRef = useRef<HTMLElement>(null)
  /** Para onde levar o usuário no próximo desenho. Ao abrir, à parte em que ele parou (RF-13). */
  const goToRef = useRef<'opened' | 'current' | 'end' | null>('opened')
  const storyAudioRef = useRef<HTMLDivElement>(null)
  const notesRef = useRef<HTMLElement>(null)
  const goToNotesRef = useRef(false)
  const ready = story !== null && fontSize !== null && notes.ready

  useLayoutEffect(() => {
    const goTo = goToRef.current
    if (!ready || !goTo) return
    goToRef.current = null
    if (goTo === 'opened' && initialScroll !== undefined) {
      currentPartRef.current?.focus({ preventScroll: true })
      window.scrollTo(0, initialScroll)
      return
    }
    // No começo da história, a tela abre no topo, com o título à vista.
    if (goTo === 'opened' && (story.status !== 'reading' || !story.currentPart)) return
    const target = goTo === 'end' ? endRef.current : (currentPartRef.current ?? endRef.current)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: goTo === 'end' ? 'nearest' : 'start' })
  }, [ready, story, initialScroll])

  // Em janela estreita, as notas abrem depois das partes, longe do botão.
  useLayoutEffect(() => {
    if (!notes.visible || !goToNotesRef.current) return
    goToNotesRef.current = false
    notesRef.current?.focus({ preventScroll: true })
    notesRef.current?.scrollIntoView({ block: 'start' })
  }, [notes.visible])

  function toggleNotes() {
    goToNotesRef.current = !notes.wide && !notes.visible
    notes.toggle()
  }

  const showNotesLabel = stickyDraft ? t.reading.showNotesWithDraft : t.reading.showNotes

  /**
   * `action` recebe a história como ela está na sua vez, porque a da tela pode ser de antes da ação
   * anterior. `null` diz que não há o que gravar, como em um clique duplo.
   */
  function run(
    place: Place,
    action: (latest: StoryDetails) => Promise<StudyStoryOutcome> | null,
    goTo: 'current' | 'end' | null = null,
  ) {
    queueRef.current = queueRef.current.then(async () => {
      setFailure(null)
      try {
        const latest = await window.mairu.stories.show(id)
        const pending = latest ? action(latest) : Promise.resolve(CHANGED)
        if (!pending) return
        // Já aqui: a tela pode receber a história nova antes da resposta.
        goToRef.current = goTo
        const outcome = await pending
        if (outcome.status === 'saved') return
        setFailure({ place, message: describeStudyFailure(t, outcome) })
      } catch {
        setFailure({ place, message: t.files.saveError })
      }
      goToRef.current = null
    })
  }

  const markPart = (story: StoryDetails, index: number, read: boolean) =>
    run(index, (latest) => {
      // As partes podem ter mudado de lugar por fora. A que não tinha id pode ter acabado de ganhar um.
      const partId = story.parts[index]?.id ?? null
      if (index >= latest.parts.length || (partId !== null && latest.parts[index]?.id !== partId))
        return Promise.resolve(CHANGED)
      return latest.read[index] === read ? null : window.mairu.stories.markPart(latest, index, read)
    })

  const changeStatus = (story: StoryDetails, change: StoryStatusChange) =>
    run(
      change === 'finish' ? 'end' : 'top',
      (latest) => {
        if (latest.status !== story.status) return null
        // RN-04: só vale a confirmação do que o usuário viu.
        if (change === 'finish' && countUnread(latest) > countUnread(story)) return Promise.resolve(CHANGED)
        return window.mairu.stories.changeStatus(latest, change)
      },
      change === 'finish' ? 'end' : 'current',
    )

  function openDialog(type: 'delete' | 'finish', story: StoryDetails) {
    // O diálogo cobre a tela, e o botão de pausar ficaria fora de alcance.
    pausePlayback()
    setDialog({ type, story })
  }

  const editStory = (story: StoryDetails) => leaveScreen(() => onEdit(story))
  const translatedIds = story?.parts.flatMap(({ id, translation }) => (id !== null && translation ? [id] : [])) ?? []
  const initialId = initialTranslatedPart === undefined ? null : story?.parts[initialTranslatedPart]?.id
  const shownTranslations = translated ?? new Set(initialId ? [initialId] : [])
  const allTranslated = translatedIds.every((id) => shownTranslations.has(id))

  function toggleTranslation(id: string) {
    const next = new Set(shownTranslations)
    if (!next.delete(id)) next.add(id)
    setTranslated(next)
  }
  const toggleAllTranslations = () => setTranslated(new Set(allTranslated ? [] : translatedIds))

  function toggleCurrentTranslation() {
    if (!story || story.status !== 'reading' || story.currentPart === null) return toggleAllTranslations()
    const part = story.parts[story.currentPart]
    if (part?.id && part.translation) toggleTranslation(part.id)
  }

  useShortcuts({
    edit: story ? () => editStory(story) : undefined,
    translation: translatedIds.length > 0 ? toggleCurrentTranslation : undefined,
    // Sem uma parte atual, como em uma história não iniciada, vale o áudio geral.
    replay: () => replayAudio((currentPartRef.current ?? storyAudioRef.current)?.querySelector('audio')),
  })

  const failureAt = (place: Place) => (failure?.place === place ? failure.message : null)

  return (
    <>
      <header className="flex flex-wrap items-center gap-3 pb-2">
        <IconButton icon={BackIcon} label={t.stories.back} onClick={() => leaveScreen(onClose)} />
        {story && (
          <>
            <h1 className="min-w-0 flex-1 basis-48 break-words">{story.title}</h1>
            <div className="flex flex-wrap items-center gap-3">
              <IconButton
                icon={SmallerFontIcon}
                label={t.reading.smallerFont}
                title={`${t.reading.smallerFont} (Ctrl -)`}
                disabled={fontSize?.canDecrease === false}
                onClick={() => changeFont('decrease')}
              />
              <IconButton
                icon={LargerFontIcon}
                label={t.reading.largerFont}
                title={`${t.reading.largerFont} (Ctrl +)`}
                disabled={fontSize?.canIncrease === false}
                onClick={() => changeFont('increase')}
              />
              {translatedIds.length > 0 && (
                <IconButton
                  icon={TranslationIcon}
                  label={allTranslated ? t.reading.hideAllTranslations : t.reading.showAllTranslations}
                  aria-pressed={allTranslated}
                  onClick={toggleAllTranslations}
                />
              )}
              <span className="relative inline-flex">
                <IconButton
                  icon={NotesIcon}
                  label={notes.visible ? t.reading.hideNotes : showNotesLabel}
                  onClick={toggleNotes}
                />
                {stickyDraft && !notes.visible && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 right-0 size-3 rounded-full bg-accent"
                  />
                )}
              </span>
              <MoreMenu
                label={t.stories.more}
                actions={[
                  { name: t.stories.edit, icon: EditIcon, shortcut: 'E', onSelect: () => editStory(story) },
                  { name: t.stories.delete, icon: DeleteIcon, onSelect: () => openDialog('delete', story) },
                ]}
              />
            </div>
          </>
        )}
      </header>
      <AlertMessage>{fontFailed && t.reading.fontNotSaved}</AlertMessage>
      <AlertMessage>{notes.failed && t.reading.notesNotSaved}</AlertMessage>
      {result.status === 'failed' && <AlertMessage>{t.stories.loadError}</AlertMessage>}
      {result.status === 'ready' && !story && <AlertMessage>{t.stories.missing}</AlertMessage>}
      {story && fontSize && notes.ready && (
        <>
          {story.audio && (
            <div ref={storyAudioRef}>
              <AudioPlayer key={story.audio} path={story.audio} label={t.audio.ofStory} tone="inverse" />
            </div>
          )}
          <section aria-label={t.reading.progress} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
              <Tag tone={story.status === 'finished' ? 'soft' : 'surface'}>{t.stories.statuses[story.status]}</Tag>
              <div className="min-w-0 flex-1 basis-60">
                <StoryProgress {...story} onCanvas />
              </div>
              {story.status === 'new' && (
                <Button variant="highlight" onClick={() => changeStatus(story, 'start')}>
                  {t.reading.start}
                </Button>
              )}
              {story.status === 'finished' && (
                <div className="flex flex-wrap gap-3">
                  <Button variant="quiet" icon={ReopenIcon} onClick={() => changeStatus(story, 'reopen')}>
                    {t.reading.reopen}
                  </Button>
                  <Button icon={RereadIcon} onClick={() => changeStatus(story, 'reread')}>
                    {t.reading.reread}
                  </Button>
                </div>
              )}
            </div>
            <AlertMessage>{failureAt('top')}</AlertMessage>
          </section>
          {story.decks.length > 0 && <LinkedDecks decks={story.decks} onOpen={onOpenDeck} onBrowse={(deckId) => leaveScreen(() => onBrowse(deckId))} />}
          <HighlightedStory
            story={story}
            notesVisible={notes.visible}
            notesRef={notesRef}
            initialNoteId={initialNoteId}
            onDraftChange={setStickyDraft}
          >
            <ol aria-label={t.reading.parts} className="flex flex-col gap-5">
              {story.parts.map((part, index) => {
                const current = story.status === 'reading' && index === story.currentPart
                return (
                  <li key={part.id ?? index} aria-current={current ? 'step' : undefined}>
                    <StoryPartCard
                      ref={current ? currentPartRef : undefined}
                      part={part}
                      position={index + 1}
                      read={story.read[index] ?? false}
                      current={current}
                      fontSize={fontSize.size}
                      failure={failureAt(index)}
                      translated={part.id !== null && shownTranslations.has(part.id)}
                      onToggleTranslation={() => part.id !== null && toggleTranslation(part.id)}
                      onMark={(read) => markPart(story, index, read)}
                    />
                  </li>
                )
              })}
            </ol>
            {story.status !== 'new' && (
              <section
                ref={endRef}
                tabIndex={-1}
                aria-label={t.reading.end}
                className="flex flex-col items-center gap-4 p-3 text-center outline-none"
              >
                {story.status === 'finished' && <p className="text-phrase font-semibold">{t.reading.finished}</p>}
                {story.status === 'reading' && story.currentPart === null && (
                  <>
                    <p role="status">{t.reading.finishInvite}</p>
                    <Button variant="highlight" icon={FinishIcon} onClick={() => changeStatus(story, 'finish')}>
                      {t.reading.finish}
                    </Button>
                  </>
                )}
                {story.status === 'reading' && story.currentPart !== null && (
                  <Button icon={FinishIcon} onClick={() => openDialog('finish', story)}>
                    {t.reading.finish}
                  </Button>
                )}
                <AlertMessage>{failureAt('end')}</AlertMessage>
              </section>
            )}
          </HighlightedStory>
        </>
      )}
      {dialog?.type === 'finish' && (
        <FinishConfirmation
          unread={countUnread(dialog.story)}
          onConfirm={() => {
            setDialog(null)
            changeStatus(dialog.story, 'finish')
          }}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog?.type === 'delete' && (
        <DeleteConfirmation
          title={t.stories.deleteTitle(dialog.story.title)}
          description={t.stories.deleteDescription(dialog.story.notes)}
          onConfirm={() => window.mairu.stories.delete(dialog.story, dialog.story.notes)}
          onDeleted={onClose}
          onCancel={() => setDialog(null)}
        />
      )}
    </>
  )
}
