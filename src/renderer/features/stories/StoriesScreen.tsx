import { type CSSProperties, useState } from 'react'
import type { StoryDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { AddIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { BrowseScreen } from '../decks/BrowseScreen'
import { useVaultData } from '../vaults/use-vault-data'
import { StoryCard } from './StoryCard'
import { StoryEditor } from './StoryEditor'
import { StoryScreen } from './StoryScreen'

/** Da nona em diante, as histórias entram juntas: esperar mais atrasaria a tela. */
const LAST_DELAYED = 7

export type StoriesView =
  | { type: 'list' }
  | { type: 'story'; id: string; scroll?: number }
  /** `scroll` é a altura em que a leitura estava, para voltar a ela. */
  | { type: 'editor'; story: StoryDetails | null; scroll?: number }
  | { type: 'browse'; storyId: string; deckId: string }

const loadStories = () => window.mairu.stories.list()

/** A lista de histórias, a história aberta, o editor ou os cards de um deck da história. */
export function StoriesScreen({
  initialView = { type: 'list' },
  onOpenDeck,
}: {
  initialView?: StoriesView
  onOpenDeck: (id: string) => void
}) {
  const [view, setView] = useState(initialView)
  const openList = () => setView({ type: 'list' })
  const openStory = (id: string, scroll?: number) =>
    setView({ type: 'story', id, ...(scroll !== undefined && { scroll }) })

  if (view.type === 'story')
    return (
      <StoryScreen
        key={view.id}
        id={view.id}
        initialScroll={view.scroll}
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
  return <StoryList onOpen={openStory} onCreate={() => setView({ type: 'editor', story: null })} />
}

function StoryList({ onOpen, onCreate }: { onOpen: (id: string) => void; onCreate: () => void }) {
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
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {stories.data.map((story, index) => (
            <li
              key={story.id}
              style={{ '--order': Math.min(index, LAST_DELAYED) } as CSSProperties}
              className="animate-rise min-w-0"
            >
              <StoryCard story={story} onOpen={() => onOpen(story.id)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
