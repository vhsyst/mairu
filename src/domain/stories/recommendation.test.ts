import { describe, expect, it } from 'vitest'
import type { StoryProgress } from './progress'
import { recommendStory, type StoryCandidate } from './recommendation'

const TODAY = '2026-12-28'
const at = (day: string) => `${day}T10:00:00-03:00`

const story = (id: string, created: string, progress: Partial<StoryProgress>): StoryCandidate => ({
  id,
  created: at(created),
  progress: { status: 'new', read: [false], currentPart: 0, finishedAt: [], lastStudiedAt: null, ...progress },
})
const newStory = (id: string, created: string) => story(id, created, {})
const reading = (id: string, studied: string) =>
  story(id, '2026-01-01', { status: 'reading', lastStudiedAt: at(studied) })
const finished = (id: string, days: string[], studied = days.at(-1)!) =>
  story(id, '2026-01-01', { status: 'finished', finishedAt: days.map(at), lastStudiedAt: at(studied) })
const recommended = (...stories: StoryCandidate[]) => recommendStory(stories, TODAY, '04:00')?.id

describe('recommendStory', () => {
  it('RN-07: first, the story being read that was studied most recently', () => {
    const others = [finished('due', ['2026-12-01']), newStory('new', '2026-01-01')]
    expect(recommended(...others, reading('older', '2026-12-20'), reading('latest', '2026-12-27'))).toBe('latest')
  })

  it('RN-07: second, a finished story that is due, starting with the one due for longer', () => {
    const others = [newStory('new', '2026-01-01'), finished('not due', ['2026-12-22'])]
    // A segunda conclusão vence em 30 dias: esta venceu em 10 de dezembro.
    const twice = finished('due for longer', ['2026-01-01', '2026-11-10'])
    expect(recommended(...others, finished('due', ['2026-12-10']), twice)).toBe('due for longer')
  })

  it('RN-07, RN-08: a story is due on the exact day, and not before', () => {
    const other = newStory('new', '2026-01-01')
    expect(recommended(other, finished('due', ['2026-12-21']))).toBe('due')
    expect(recommended(other, finished('tomorrow', ['2026-12-22']))).toBe('new')
  })

  it('RN-07: third, the oldest story that was not started', () => {
    const stories = [finished('not due', ['2026-12-22']), newStory('newer', '2026-05-01'), newStory('older', '2026-02-01')]
    expect(recommended(...stories)).toBe('older')
  })

  it('RN-07: at last, the finished story that was not read for longer', () => {
    // A primeira foi concluída antes, mas teve uma parte marcada depois.
    const stories = [finished('read again', ['2026-12-23'], '2026-12-27'), finished('forgotten', ['2026-12-24'])]
    expect(recommended(...stories)).toBe('forgotten')
  })

  it('RN-07: recommends nothing without stories, and the same one in any order on a tie', () => {
    expect(recommended()).toBeUndefined()
    const tie = [newStory('b', '2026-01-01'), newStory('a', '2026-01-01')]
    expect(recommended(...tie)).toBe('a')
    expect(recommended(...tie.reverse())).toBe('a')
  })
})
