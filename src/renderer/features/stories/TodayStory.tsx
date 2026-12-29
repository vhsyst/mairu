import type { StoryStatus, StorySummary, TodayStories } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Tag } from '../../components/Tag'
import { describePlace, STATUS_NAMES } from './messages'
import { StoryProgress } from './StoryProgress'

/** Todos só abrem a leitura: começar e reler continuam sendo escolhas feitas lá (RN-03, RN-05). */
const ACTIONS: Record<StoryStatus, string> = { new: 'Ler', reading: 'Continuar', finished: 'Abrir história' }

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
            <div className="flex flex-col gap-2">
              <h2 id="today-story-title">Histórias</h2>
              <p className="text-ink-2">Escreva ou cole a primeira. Ela não precisa de um deck.</p>
            </div>
            <div className="mt-auto">
              <Button variant="highlight" onClick={onCreate}>
                Criar a primeira história
              </Button>
            </div>
          </>
        ))}
    </Card>
  )
}

function Recommended({ story, onOpen }: { story: StorySummary; onOpen: (id: string) => void }) {
  return (
    <>
      <Tag>{STATUS_NAMES[story.status]}</Tag>
      <div className="flex max-w-full flex-col gap-2">
        <h2 id="today-story-title" className="line-clamp-3 text-[1.75rem] break-words">
          {story.title}
        </h2>
        <p className="text-ink-2">{describePlace(story)}</p>
      </div>
      <div className="mt-auto flex w-full flex-col items-end gap-4">
        <StoryProgress {...story} />
        <Button variant="highlight" onClick={() => onOpen(story.id)}>
          {ACTIONS[story.status]}
        </Button>
      </div>
    </>
  )
}
