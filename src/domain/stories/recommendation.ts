import { rereadDayOf, type StoryProgress } from './progress'

export interface StoryCandidate {
  id: string
  /** ISO 8601 com fuso. */
  created: string
  progress: StoryProgress
}

/**
 * A história recomendada agora (RN-07). `null` se não há nenhuma. `today` é o dia de estudo atual. Nos
 * empates vale o id, para duas máquinas com os mesmos arquivos recomendarem a mesma.
 */
export function recommendStory<T extends StoryCandidate>(
  stories: readonly T[],
  today: string,
  dayStart: string,
): T | null {
  const withStatus = (status: StoryProgress['status']) => stories.filter(({ progress }) => progress.status === status)
  const finished = withStatus('finished')
  const rereadDay = ({ progress }: T) => rereadDayOf(progress, dayStart) ?? ''
  const due = finished.filter((story) => rereadDay(story) <= today)

  return (
    firstBy(withStatus('reading'), (story) => -studiedAt(story)) ??
    firstBy(due, (story) => Date.parse(rereadDay(story))) ??
    firstBy(withStatus('new'), ({ created }) => Date.parse(created)) ??
    firstBy(finished, studiedAt)
  )
}

const studiedAt = ({ created, progress }: StoryCandidate) => Date.parse(progress.lastStudiedAt ?? created)

function firstBy<T extends StoryCandidate>(stories: readonly T[], orderOf: (story: T) => number): T | null {
  const [first] = stories.toSorted((a, b) => orderOf(a) - orderOf(b) || (a.id < b.id ? -1 : 1))
  return first ?? null
}
