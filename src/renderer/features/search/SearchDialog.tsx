import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import type { Excerpt, SearchGroup, SearchResult } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Dialog } from '../../components/Dialog'
import { DecksIcon, type Icon, NotesIcon, ReviewIcon, StoriesIcon, TranslationIcon } from '../../components/icons'
import { type Texts, useTexts } from '../../components/language-store'
import { TextField } from '../../components/TextField'

const ICONS: Record<SearchResult['type'], Icon> = {
  story: StoriesIcon,
  translation: TranslationIcon,
  card: ReviewIcon,
  deck: DecksIcon,
  note: NotesIcon,
}

/** O que foi achado, com o texto que o achou. */
interface Found {
  search: string
  groups: SearchGroup[]
}

const NOTHING: Found = { search: '', groups: [] }

const keyOf = (result: SearchResult) =>
  `${result.type}-${result.id}${'part' in result ? `-${result.part ?? 'title'}` : ''}`

/** A busca no vault inteiro. O foco fica sempre no campo, e as setas andam pelos resultados. */
export function SearchDialog({
  openStoryId,
  onOpen,
  onClose,
}: {
  /** Os resultados desta história vêm primeiro. */
  openStoryId: string | null
  onOpen: (result: SearchResult, search: string) => void
  onClose: () => void
}) {
  const t = useTexts()
  const [search, setSearch] = useState('')
  const [found, setFound] = useState(NOTHING)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(0)
  /** Um Enter antes de a resposta aparecer espera por ela, para não abrir um resultado do texto anterior. */
  const [opening, setOpening] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  /** Uma busca por vez. Ao terminar, vale o último texto digitado, e os do meio são pulados. */
  const latestRef = useRef('')
  const runningRef = useRef(false)
  const results = found.groups.flatMap(({ results }) => results)

  async function find(text: string) {
    latestRef.current = text
    if (runningRef.current) return
    runningRef.current = true
    try {
      let done: string | null = null
      while (done !== latestRef.current) {
        done = latestRef.current
        const groups = await window.mairu.search.find(done, openStoryId)
        setFound({ search: done, groups })
        setActive(0)
      }
      setFailed(false)
    } catch {
      setFound(NOTHING)
      setFailed(true)
      setOpening(false)
    } finally {
      runningRef.current = false
    }
  }

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [active, found])

  useEffect(() => {
    if (!opening || found.search !== search) return
    setOpening(false)
    const first = found.groups[0]?.results[0]
    if (first) onOpen(first, search)
  }, [opening, found, search])

  function handleKey(event: KeyboardEvent) {
    // No japonês, o Enter e as setas também escolhem a palavra que está sendo escrita.
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      // Sem isto, com um texto no campo, o primeiro Esc só o apagaria.
      event.preventDefault()
      return onClose()
    }
    if (event.key === 'Enter' && found.search !== search) {
      event.preventDefault()
      setOpening(true)
      return
    }
    if (results.length === 0) return
    if (event.key === 'ArrowDown') setActive((active + 1) % results.length)
    else if (event.key === 'ArrowUp') setActive((active - 1 + results.length) % results.length)
    else if (event.key === 'Enter') {
      const result = results[active]
      if (result) onOpen(result, found.search)
    } else return
    event.preventDefault()
  }

  const activeResult = results[active]
  let position = 0
  return (
    <Dialog labelledBy="search-title" wide onClose={onClose}>
      <div className="flex flex-col gap-5">
        <h2 id="search-title">{t.search.title}</h2>
        <TextField
          label={t.search.field}
          type="search"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
          aria-activedescendant={activeResult && `search-${keyOf(activeResult)}`}
          autoComplete="off"
          spellCheck={false}
          autoFocus
          value={search}
          onChange={(event) => {
            setOpening(false)
            setSearch(event.target.value)
            void find(event.target.value)
          }}
          onKeyDown={handleKey}
        />
        {/* A altura é fixa, para a janela não pular a cada letra. */}
        <div ref={listRef} className="-mx-3 h-[min(28rem,50vh)] overflow-y-auto px-1 py-1">
          <p role="status" className="px-2 break-words text-ink-2 empty:hidden">
            {describe(t, found, results.length)}
          </p>
          <AlertMessage>{failed && t.search.error}</AlertMessage>
          <div id="search-results" role="listbox" aria-label={t.search.results} className="flex flex-col gap-5">
            {found.groups.map(({ type, total, results }) => (
              <div key={type} role="group" aria-labelledby={`search-group-${type}`} className="flex flex-col gap-1">
                <p id={`search-group-${type}`} className="px-2 text-caption font-semibold text-ink-2">
                  {t.search.groups[type]} · {total > results.length ? t.common.position(results.length, total) : t.format.number(total)}
                </p>
                {results.map((result) => {
                  const index = position++
                  return (
                    <ResultOption
                      key={keyOf(result)}
                      result={result}
                      selected={index === active}
                      inOpenStory={type === 'open'}
                      onOpen={() => onOpen(result, found.search)}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  )
}

function describe(t: Texts, { search }: Found, results: number): string {
  if (search.trim() === '') return t.search.hint
  return results === 0 ? t.search.nothing(search.trim()) : ''
}

/** Uma opção da lista. O foco continua no campo, então ela não é um botão. */
function ResultOption({
  result,
  selected,
  inOpenStory,
  onOpen,
}: {
  result: SearchResult
  selected: boolean
  inOpenStory: boolean
  onOpen: () => void
}) {
  const t = useTexts()
  const ResultIcon = ICONS[result.type]
  const place = placeOf(t, result, inOpenStory)
  return (
    <div
      id={`search-${keyOf(result)}`}
      role="option"
      aria-selected={selected}
      // O campo não pode perder o foco antes do clique.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onOpen}
      className="flex min-h-14 cursor-pointer items-start gap-3 rounded-tile px-2 py-2.5 transition-colors duration-200 hover:bg-soft aria-selected:bg-soft"
    >
      <ResultIcon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-2" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="line-clamp-2 font-semibold break-words">
          {result.title.text ? <MarkedText {...result.title} /> : t.review.audioOnly}
        </span>
        {result.text && (
          <span className="line-clamp-2 text-sm break-words text-ink-2">
            <MarkedText {...result.text} />
          </span>
        )}
        {place && <span className="text-caption break-words text-ink-2">{place}</span>}
      </span>
    </div>
  )
}

/** Onde o resultado está: a parte, o deck ou a história. */
function placeOf(t: Texts, result: SearchResult, inOpenStory: boolean): string | null {
  switch (result.type) {
    case 'story':
      return result.part === null ? null : t.reading.part(result.part + 1)
    case 'translation':
      return inOpenStory ? t.search.translationOf(result.part + 1) : t.reading.part(result.part + 1)
    case 'card':
      return result.deckName
    case 'deck':
      return null
    case 'note':
      return inOpenStory ? t.search.note : result.storyTitle
  }
}

function MarkedText({ text, matches }: Excerpt) {
  let end = 0
  return (
    <>
      {matches.map((match) => {
        const before = text.slice(end, match.start)
        end = match.end
        return (
          <span key={match.start}>
            {before}
            <mark className="bg-mark text-on-mark">{text.slice(match.start, match.end)}</mark>
          </span>
        )
      })}
      {text.slice(end)}
    </>
  )
}
