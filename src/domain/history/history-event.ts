/** 1 Pular, 2 Difícil, 3 Moderado, 4 Fácil. */
export type Rating = 1 | 2 | 3 | 4

interface EventBase {
  id: string
  /** ISO 8601 com fuso, como está no arquivo. Compare como instante, nunca como texto. */
  at: string
}

export interface ReviewEvent extends EventBase {
  type: 'review'
  card: string
  rating: Rating
}

/** Anula uma revisão (RN-49). Não anula outros eventos nem outro `undo`. */
export interface UndoEvent extends EventBase {
  type: 'undo'
  /** Id da revisão. */
  target: string
}

export interface PartEvent extends EventBase {
  type: 'part_read' | 'part_unread'
  story: string
  part: string
}

export interface StoryEvent extends EventBase {
  type: 'story_started' | 'story_finished' | 'story_reopened' | 'story_reread'
  story: string
}

/** Os eventos de que sai o progresso de uma história. */
export type StoryHistoryEvent = PartEvent | StoryEvent

export type HistoryEvent = ReviewEvent | UndoEvent | StoryHistoryEvent
