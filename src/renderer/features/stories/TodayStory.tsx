import type { StorySummary, TodayStories } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { AddIcon, StoriesIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { Tag } from '../../components/Tag'
import { describePlace } from './messages'
import { StoryProgress } from './StoryProgress'

/** A história recomendada, ao lado do deck do dia (RF-03). `null` guarda o lugar até os dados chegarem. */
export function TodayStory({
  data,
  onOpen,
  onCreate,
}: {
  data: TodayStories | null
  onOpen: (id: string) => void
  onCreate: () => void
}) {
  const t = useTexts()
  return (
    <Card
      aria-labelledby={data ? 'today-story-title' : undefined}
      className="animate-rise flex min-h-85 flex-col items-start gap-5 [--order:1] lg:col-span-5"
    >
      {data &&
        (data.recommended ? (
          <Recommended story={data.recommended} onOpen={onOpen} />
        ) : (
          <>
            <StoriesIcon size={48} weight="duotone" aria-hidden="true" className="text-accent" />
            <div className="flex flex-col gap-1.5">
              <h2 id="today-story-title">{t.stories.title}</h2>
              <p className="text-ink-2">{t.stories.emptyDescription}</p>
            </div>
            <div className="mt-auto">
              <Button variant="highlight" icon={AddIcon} onClick={onCreate}>
                {t.stories.createFirst}
              </Button>
            </div>
          </>
        ))}
    </Card>
  )
}

function Recommended({ story, onOpen }: { story: StorySummary; onOpen: (id: string) => void }) {
  const t = useTexts()
  return (
    <>
      <Tag>{t.stories.statuses[story.status]}</Tag>
      <div className="flex max-w-full flex-col gap-1.5">
        <h2 id="today-story-title" className="line-clamp-3 text-[1.75rem] break-words">
          {story.title}
        </h2>
        <p className="text-ink-2">{describePlace(t, story)}</p>
      </div>
      <div className="mt-auto flex w-full flex-col items-end gap-4">
        <StoryProgress {...story} />
        <Button variant="highlight" onClick={() => onOpen(story.id)}>
          {/* Todos só abrem a leitura: começar e reler continuam sendo escolhas feitas lá (RN-03, RN-05). */}
          {t.stories.actions[story.status]}
        </Button>
      </div>
    </>
  )
}
