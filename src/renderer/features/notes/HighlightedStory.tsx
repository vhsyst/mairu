import { type MouseEvent, type ReactNode, type Ref, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { HighlightDetails, SaveNoteOutcome, StickyDetails, StoryDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { useTexts } from '../../components/language-store'
import { leaveScreen } from '../../components/unsaved-changes'
import { HighlightList } from './HighlightList'
import { describeNoteFailure } from './messages'
import { NotePopup } from './NotePopup'
import { NotesColumn } from './NotesColumn'
import { SelectionBar } from './SelectionBar'
import { type StickyEditor, StickyNotes } from './StickyNotes'
import {
  areaOf,
  containsPoint,
  paintHighlights,
  partTextsIn,
  type SelectedText,
  textOf,
  toDomRanges,
} from './text-highlight'
import { useTextSelection } from './use-text-selection'

/** Um trecho selecionado, com a história de onde ele veio: se ela mudar, grifar precisa falhar. */
interface NewHighlight {
  selected: SelectedText
  revision: string
  ranges: Range[]
}

/** Muda a cada abertura, para um popup nunca herdar o texto do anterior. */
type Opened = { key: number } & (
  | { type: 'new'; draft: NewHighlight }
  | { type: 'saved'; highlight: HighlightDetails; opener: HTMLElement | null }
)

const isShown = (element: HTMLElement | null) => element?.checkVisibility() === true

/**
 * As partes de uma história com os grifos e os post-its dela. `children` são as partes, com
 * `data-part-text` em cada texto.
 */
export function HighlightedStory({
  story,
  notesVisible,
  notesRef,
  initialNoteId = null,
  onDraftChange,
  children,
}: {
  story: StoryDetails
  notesVisible: boolean
  notesRef: Ref<HTMLElement>
  /** Um grifo achado na busca, que já começa com a nota aberta. */
  initialNoteId?: string | null
  /** Se um post-it tem texto não salvo. Precisa ser estável. */
  onDraftChange: (dirty: boolean) => void
  children: ReactNode
}) {
  const t = useTexts()
  const [highlights, setHighlights] = useState<readonly HighlightDetails[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [selection, setSelection] = useState<NewHighlight | null>(null)
  /** O popup e o post-it em edição nunca ficam abertos juntos: só há um texto não salvo por vez. */
  const [opened, setOpened] = useState<Opened | null>(null)
  const [stickyEditor, setStickyEditor] = useState<StickyEditor | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const textRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLElement>(null)
  /** Onde cada grifo está na página. */
  const rangesRef = useRef(new Map<string, Range[]>())
  const nextKey = useRef(0)
  const initialNoteRef = useRef(initialNoteId)
  /** Para onde vai o foco quando o popup sair da página. */
  const focusRef = useRef<{ element: HTMLElement; scroll: boolean } | null>(null)

  // `story` é outro objeto a cada mudança no vault, também quando só um grifo mudou.
  useEffect(() => {
    if (!textRef.current) return
    let active = true
    const texts = [...partTextsIn(textRef.current)].flatMap(([position, element]) => {
      const partId = story.parts[position]?.id
      return partId ? [{ partId, text: textOf(element) }] : []
    })
    window.mairu.highlights.list(story.id, texts).then(
      (found) => {
        if (!active) return
        setHighlights(found)
        setLoadFailed(false)
      },
      () => active && setLoadFailed(true),
    )
    return () => {
      active = false
    }
  }, [story])

  const openedId = opened?.type === 'saved' ? opened.highlight.id : null
  const draftRanges = opened?.type === 'new' ? opened.draft.ranges : null
  useLayoutEffect(() => {
    if (!textRef.current) return
    const elements = partTextsIn(textRef.current)
    const found = new Map<string, Range[]>()
    for (const { id, partId, range } of highlights) {
      const element = elements.get(story.parts.findIndex((part) => part.id === partId))
      if (element && range) found.set(id, toDomRanges(element, range))
    }
    rangesRef.current = found
    paintHighlights('note', [...found].flatMap(([id, ranges]) => (id === openedId ? [] : ranges)))
    paintHighlights('note-open', draftRanges ?? found.get(openedId ?? '') ?? [])
    // As partes só mudam junto com `highlights`, que é buscado de novo a cada história recebida.
  }, [highlights, openedId, draftRanges])
  useEffect(
    () => () => {
      paintHighlights('note', [])
      paintHighlights('note-open', [])
    },
    [],
  )

  // Depois da pintura acima, que diz onde o trecho está.
  useLayoutEffect(() => {
    const highlight = highlights.find(({ id }) => id === initialNoteRef.current)
    if (!highlight) return
    initialNoteRef.current = null
    openHighlight(highlight, document.querySelector<HTMLElement>(`[data-note="${highlight.id}"] button`))
  }, [highlights])

  // Depois que o popup e a confirmação saíram, porque eles também devolvem o foco.
  useLayoutEffect(() => {
    if (opened || !focusRef.current) return
    const { element, scroll } = focusRef.current
    focusRef.current = null
    element.focus({ preventScroll: !scroll })
  }, [opened])

  useTextSelection(textRef, (selected) => {
    setMessage('')
    const element = selected && textRef.current && partTextsIn(textRef.current).get(selected.position)
    if (!element) return setSelection(null)
    // RN-31: selecionar sobre um grifo abre o que já existe.
    const partId = story.parts[selected.position]?.id
    const existing = highlights.find(
      ({ partId: other, range }) =>
        other === partId && range && range.start < selected.range.end && selected.range.start < range.end,
    )
    if (existing) {
      window.getSelection()?.removeAllRanges()
      setSelection(null)
      return openHighlight(existing, null)
    }
    setSelection({ selected, revision: story.revision, ranges: toDomRanges(element, selected.range) })
  })

  function openHighlight(highlight: HighlightDetails, opener: HTMLElement | null) {
    if (highlight.id === openedId) return
    leaveScreen(() => {
      const area = areaOf(rangesRef.current.get(highlight.id) ?? [])
      // Aberto pela lista, o trecho pode estar fora da janela.
      if (opener && area && (area.top < 0 || area.bottom > window.innerHeight))
        window.scrollBy({ top: area.top - window.innerHeight / 3 })
      setStickyEditor(null)
      setOpened({ key: nextKey.current++, type: 'saved', highlight, opener })
    })
  }

  function openAt(event: MouseEvent) {
    if ((event.target as Element).closest('a, button, input, label') || !window.getSelection()?.isCollapsed) return
    const { clientX, clientY } = event
    const found = highlights.find(({ id }) => containsPoint(rangesRef.current.get(id) ?? [], clientX, clientY))
    if (found) openHighlight(found, null)
  }

  const create = ({ selected, revision }: NewHighlight, note: string) =>
    window.mairu.highlights.create({ storyId: story.id, revision, ...selected, note })

  async function highlightOnly(draft: NewHighlight) {
    setSaving(true)
    setMessage('')
    try {
      const outcome = await create(draft, '')
      if (outcome.status === 'saved') {
        window.getSelection()?.removeAllRanges()
        setSelection(null)
        setAnnouncement(t.notes.highlighted)
      } else setMessage(describeNoteFailure(t, outcome))
    } catch {
      setMessage(t.files.saveError)
    } finally {
      setSaving(false)
    }
  }

  function annotate(draft: NewHighlight) {
    leaveScreen(() => {
      window.getSelection()?.removeAllRanges()
      setSelection(null)
      setStickyEditor(null)
      setOpened({ key: nextKey.current++, type: 'new', draft })
    })
  }

  function editSticky(sticky: StickyDetails | null) {
    leaveScreen(() => {
      setOpened(null)
      setStickyEditor({ key: nextKey.current++, sticky })
    })
  }

  function save(target: Opened, text: string, revision: string | null): Promise<SaveNoteOutcome> {
    if (target.type === 'new') return create(target.draft, text)
    return window.mairu.notes.edit(target.highlight.id, revision ?? target.highlight.revision, text)
  }

  function close(target: Opened, reason: 'done' | 'outside' | 'deleted') {
    const opener = target.type === 'saved' ? target.opener : null
    if (reason === 'done' && opener && isShown(opener)) focusRef.current = { element: opener, scroll: true }
    else if (reason !== 'outside') {
      const element = reason === 'deleted' && isShown(listRef.current) ? listRef.current : partOf(target)
      if (element) focusRef.current = { element, scroll: false }
    }
    if (reason === 'deleted') setAnnouncement(t.notes.removed)
    setOpened(null)
  }

  /** O card do trecho, para o Tab continuar dali. */
  function partOf(target: Opened): HTMLElement | null {
    const ranges = target.type === 'new' ? target.draft.ranges : rangesRef.current.get(target.highlight.id)
    return ranges?.[0]?.startContainer.parentElement?.closest<HTMLElement>('[tabindex="-1"]') ?? listRef.current
  }

  function anchorOf(target: Opened): DOMRect | null {
    if (target.type === 'new') return areaOf(target.draft.ranges)
    const area = areaOf(rangesRef.current.get(target.highlight.id) ?? [])
    if (area) return area
    // Com a coluna escondida, a linha da lista não tem lugar na janela.
    return target.opener && isShown(target.opener) ? target.opener.getBoundingClientRect() : null
  }

  const current = opened?.type === 'saved' ? highlights.find(({ id }) => id === opened.highlight.id) : undefined

  return (
    <div
      className={`grid items-start gap-5 ${notesVisible ? 'lg:grid-cols-[minmax(0,1fr)_16.25rem]' : ''}`}
    >
      {/* O clique é um atalho do mouse. Pelo teclado, a lista abre os mesmos grifos. */}
      <div ref={textRef} onClick={openAt} className="flex min-w-0 flex-col gap-5">
        {children}
      </div>
      <NotesColumn ref={notesRef} visible={notesVisible}>
        <StickyNotes
          storyId={story.id}
          editor={stickyEditor}
          onEdit={editSticky}
          onClose={() => setStickyEditor(null)}
          onAnnounce={setAnnouncement}
          onDraftChange={onDraftChange}
        />
        <HighlightList
          ref={listRef}
          highlights={highlights}
          partIds={story.parts.map(({ id }) => id)}
          onOpen={openHighlight}
          onRemoved={() => {
            setAnnouncement(t.notes.removed)
            listRef.current?.focus({ preventScroll: true })
          }}
        />
      </NotesColumn>
      <AlertMessage>{loadFailed && t.notes.loadError}</AlertMessage>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {selection && (
        <SelectionBar
          anchor={() => areaOf(selection.ranges)}
          saving={saving}
          message={message}
          onHighlight={() => void highlightOnly(selection)}
          onAnnotate={() => annotate(selection)}
        />
      )}
      {opened && (
        <NotePopup
          key={opened.key}
          highlight={opened.type === 'saved' ? (current ?? opened.highlight) : null}
          missing={opened.type === 'saved' && !current}
          anchor={() => anchorOf(opened)}
          onSave={(text, revision) => save(opened, text, revision)}
          onClose={(reason) => close(opened, reason)}
          onDeleted={() => close(opened, 'deleted')}
        />
      )}
    </div>
  )
}
