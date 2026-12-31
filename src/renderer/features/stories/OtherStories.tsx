import type { CSSProperties } from 'react'
import type { StorySummary } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { StoriesIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { StoryCard } from './StoryCard'

/** Mais que isto pesaria o painel de um vault grande. */
const LIMIT = 6

/** As primeiras histórias além da recomendada, na ordem da lista, com as concluídas no fim (RF-04). */
export function OtherStories({
  stories,
  onOpen,
  onOpenAll,
}: {
  stories: StorySummary[]
  onOpen: (id: string) => void
  onOpenAll: () => void
}) {
  const t = useTexts()
  return (
    <section aria-labelledby="other-stories-title" className="flex flex-col gap-5 pt-2 lg:col-span-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="other-stories-title">{t.stories.others}</h2>
        {stories.length > LIMIT && (
          // Sem isto, a altura do botão afastaria o título dos cards.
          <div className="-my-2.5">
            <Button variant="quiet" icon={StoriesIcon} onClick={onOpenAll}>
              {t.stories.openAll}
            </Button>
          </div>
        )}
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stories.slice(0, LIMIT).map((story) => (
          <li key={story.id} style={{ '--order': 3 } as CSSProperties} className="animate-rise min-w-0">
            <StoryCard story={story} onOpen={() => onOpen(story.id)} />
          </li>
        ))}
      </ul>
    </section>
  )
}
