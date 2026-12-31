import type { StorySummary } from '../../../shared/ipc'
import { useTexts } from '../../components/language-store'
import { Tag } from '../../components/Tag'
import { StoryProgress } from './StoryProgress'

/** Uma história na lista ou no painel. As concluídas ficam em `done`. */
export function StoryCard({ story, onOpen }: { story: StorySummary; onOpen: () => void }) {
  const t = useTexts()
  const finished = story.status === 'finished'
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex size-full min-h-44 flex-col items-start justify-between gap-7 rounded-card p-5.5 text-left transition-[translate,box-shadow] duration-360 ease-smooth hover:-translate-y-1 hover:shadow-raised sm:p-7 ${finished ? 'bg-done' : 'bg-surface shadow-rest'}`}
    >
      <span className="flex max-w-full flex-col items-start gap-3">
        <Tag tone={finished ? 'surface' : 'soft'}>{t.stories.statuses[story.status]}</Tag>
        <span className="max-w-full text-[1.375rem] leading-tight font-semibold tracking-tight break-words">
          {story.title}
        </span>
      </span>
      <StoryProgress {...story} />
    </button>
  )
}
