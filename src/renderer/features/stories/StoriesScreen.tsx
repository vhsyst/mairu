import { Plus } from 'lucide-react'
import { type CSSProperties, useState } from 'react'
import type { StoryDetails, StorySummary } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { Tag } from '../../components/Tag'
import { useVaultData } from '../vaults/use-vault-data'
import { LOAD_ERROR, STATUS_NAMES } from './messages'
import { StoryEditor } from './StoryEditor'
import { StoryProgress } from './StoryProgress'
import { StoryScreen } from './StoryScreen'

/** Da nona em diante, as histórias entram juntas: esperar mais atrasaria a tela. */
const LAST_DELAYED = 7

type View = { type: 'list' } | { type: 'story'; id: string } | { type: 'editor'; story: StoryDetails | null }

const loadStories = () => window.mairu.stories.list()

/** A lista de histórias, a história aberta ou o editor. */
export function StoriesScreen() {
  const [view, setView] = useState<View>({ type: 'list' })
  const openList = () => setView({ type: 'list' })
  const openStory = (id: string) => setView({ type: 'story', id })

  if (view.type === 'story')
    return (
      <StoryScreen
        key={view.id}
        id={view.id}
        onClose={openList}
        onEdit={(story) => setView({ type: 'editor', story })}
      />
    )
  if (view.type === 'editor') {
    const { story } = view
    return <StoryEditor story={story} onSaved={openStory} onCancel={story ? () => openStory(story.id) : openList} />
  }
  return <StoryList onOpen={openStory} onCreate={() => setView({ type: 'editor', story: null })} />
}

function StoryList({ onOpen, onCreate }: { onOpen: (id: string) => void; onCreate: () => void }) {
  const stories = useVaultData(loadStories)
  const newStory = (
    <Button variant="primary" icon={Plus} onClick={onCreate}>
      Nova história
    </Button>
  )

  return (
    <section aria-labelledby="stories-title" className="flex flex-col gap-7">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
        <h1 id="stories-title">Histórias</h1>
        {stories.status === 'ready' && stories.data.length > 0 && newStory}
      </div>
      {stories.status === 'failed' && <AlertMessage>{LOAD_ERROR}</AlertMessage>}
      {stories.status === 'ready' && stories.data.length === 0 && (
        <EmptyState title="Nenhuma história ainda" action={newStory}>
          Escreva ou cole a primeira. Ela não precisa de um deck.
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

function StoryCard({ story, onOpen }: { story: StorySummary; onOpen: () => void }) {
  const finished = story.status === 'finished'
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex size-full min-h-44 flex-col items-start justify-between gap-7 rounded-card p-5.5 text-left transition-[translate,box-shadow] duration-360 ease-smooth hover:-translate-y-1 hover:shadow-raised sm:p-7 ${finished ? 'bg-soft' : 'bg-surface shadow-rest'}`}
    >
      <span className="flex max-w-full flex-col items-start gap-3">
        <Tag tone={finished ? 'surface' : 'soft'}>{STATUS_NAMES[story.status]}</Tag>
        <span className="max-w-full text-[1.375rem] leading-tight font-semibold tracking-tight break-words">
          {story.title}
        </span>
      </span>
      <StoryProgress {...story} />
    </button>
  )
}
