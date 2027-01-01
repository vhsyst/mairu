import { type CSSProperties, memo, useCallback, useEffect, useMemo, useState } from 'react'
import type { StoryDetails, StorySummary } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { AddIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { ListFilters } from '../../components/ListFilters'
import { SelectField } from '../../components/TextField'
import { useFilter } from '../../components/use-filter'
import { BrowseScreen } from '../decks/BrowseScreen'
import { useVaultData } from '../vaults/use-vault-data'
import { ALL_STORIES, filterStories, type StoriesFilter } from './filter-stories'
import { StoryCard } from './StoryCard'
import { StoryEditor } from './StoryEditor'
import { StoryScreen } from './StoryScreen'

/** Da nona em diante, as histórias entram juntas: esperar mais atrasaria a tela. */
const LAST_DELAYED = 7

export type StoriesView =
  | { type: 'list' }
  /** `translatedPart` é a posição de uma parte que abre com a tradução à vista. */
  | { type: 'story'; id: string; scroll?: number; noteId?: string; translatedPart?: number }
  /** `scroll` é a altura em que a leitura estava, para voltar a ela. */
  | { type: 'editor'; story: StoryDetails | null; scroll?: number }
  | { type: 'browse'; storyId: string; deckId: string }

/** O filtro da lista, guardado por quem abre a tela, para não se perder ao sair dela. */
interface ListFilter {
  filter: StoriesFilter
  onFilter: (filter: StoriesFilter) => void
}

const loadStories = () => window.mairu.stories.list()

/** A lista de histórias, a história aberta, o editor ou os cards de um deck da história. */
export function StoriesScreen({
  initialView = { type: 'list' },
  filter,
  onFilter,
  onOpenDeck,
  onStoryChange,
}: ListFilter & {
  initialView?: StoriesView
  onOpenDeck: (id: string) => void
  /** A história aberta na leitura ou no editor, ou `null`. Precisa ser estável. */
  onStoryChange: (id: string | null) => void
}) {
  const [view, setView] = useState(initialView)
  const openList = () => setView({ type: 'list' })
  // Estável, para a lista não ser redesenhada a cada letra do filtro.
  const openStory = useCallback(
    (id: string, scroll?: number) => setView({ type: 'story', id, ...(scroll !== undefined && { scroll }) }),
    [],
  )

  const openStoryId = view.type === 'story' ? view.id : view.type === 'editor' ? (view.story?.id ?? null) : null
  useEffect(() => {
    onStoryChange(openStoryId)
    return () => onStoryChange(null)
  }, [openStoryId, onStoryChange])

  if (view.type === 'story')
    return (
      <StoryScreen
        key={view.id}
        id={view.id}
        initialScroll={view.scroll}
        initialNoteId={view.noteId}
        initialTranslatedPart={view.translatedPart}
        onClose={openList}
        onEdit={(story) => setView({ type: 'editor', story, scroll: window.scrollY })}
        onOpenDeck={onOpenDeck}
        onBrowse={(deckId) => setView({ type: 'browse', storyId: view.id, deckId })}
      />
    )
  if (view.type === 'browse') return <BrowseScreen deckId={view.deckId} onClose={() => openStory(view.storyId)} />
  if (view.type === 'editor') {
    const { story, scroll } = view
    return (
      <StoryEditor
        story={story}
        onSaved={(id) => openStory(id, scroll)}
        onCancel={story ? () => openStory(story.id, scroll) : openList}
      />
    )
  }
  return (
    <StoryList
      filter={filter}
      onFilter={onFilter}
      onOpen={openStory}
      onCreate={() => setView({ type: 'editor', story: null })}
    />
  )
}

function StoryList({
  filter,
  onFilter,
  onOpen,
  onCreate,
}: ListFilter & { onOpen: (id: string) => void; onCreate: () => void }) {
  const t = useTexts()
  const stories = useVaultData(loadStories)
  const newStory = (
    <Button variant="primary" icon={AddIcon} onClick={onCreate}>
      {t.stories.new}
    </Button>
  )

  return (
    <section aria-labelledby="stories-title" className="flex flex-col gap-7">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
        <h1 id="stories-title">{t.stories.title}</h1>
        {stories.status === 'ready' && stories.data.length > 0 && newStory}
      </div>
      {stories.status === 'failed' && <AlertMessage>{t.stories.loadError}</AlertMessage>}
      {stories.status === 'ready' && stories.data.length === 0 && (
        <EmptyState title={t.stories.empty} action={newStory}>
          {t.stories.emptyDescription}
        </EmptyState>
      )}
      {stories.status === 'ready' && stories.data.length > 0 && (
        <FilteredStories stories={stories.data} filter={filter} onFilter={onFilter} onOpen={onOpen} />
      )}
    </section>
  )
}

const STATUSES = ['all', 'new', 'reading', 'finished'] as const

function FilteredStories({
  stories,
  filter,
  onFilter,
  onOpen,
}: ListFilter & { stories: StorySummary[]; onOpen: (id: string) => void }) {
  const t = useTexts()
  const { applied, entering, change } = useFilter(filter, onFilter)
  const found = useMemo(() => filterStories(stories, applied), [stories, applied])
  return (
    <div className="flex flex-col gap-5">
      <ListFilters
        label={t.stories.search}
        search={filter.search}
        onSearch={(search) => change({ ...filter, search })}
        active={filter.search.trim() !== '' || filter.status !== null}
        onClear={() => change(ALL_STORIES)}
        found={found.length}
        total={t.stories.count(stories.length)}
      >
        <SelectField
          label={t.stories.statusFilter}
          options={STATUSES.map((value) => ({ value, name: t.stories.statusOptions[value] }))}
          value={filter.status ?? 'all'}
          onChange={(status) => change({ ...filter, status: status === 'all' ? null : status })}
        />
      </ListFilters>
      <StoryGrid stories={found} entering={entering} onOpen={onOpen} />
    </div>
  )
}

const StoryGrid = memo(function StoryGrid({
  stories,
  entering,
  onOpen,
}: {
  stories: StorySummary[]
  entering: boolean
  onOpen: (id: string) => void
}) {
  if (stories.length === 0) return null
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {stories.map((story, index) => (
        <li
          key={story.id}
          style={{ '--order': Math.min(index, LAST_DELAYED) } as CSSProperties}
          className={`min-w-0 ${entering ? 'animate-rise' : ''}`}
        >
          <StoryCard story={story} onOpen={() => onOpen(story.id)} />
        </li>
      ))}
    </ul>
  )
})
