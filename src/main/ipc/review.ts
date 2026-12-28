import { ipcMain } from 'electron'
import { answerCard } from '../../application/review/answer-card'
import { type ReviewDeck, showReview } from '../../application/review/show-review'
import { undoAnswer } from '../../application/review/undo-answer'
import { createId } from '../../infrastructure/vault/create-id'
import { type AnswerOutcome, IPC_CHANNELS, type Rating, type ReviewState, type UndoOutcome } from '../../shared/ipc'
import type { OpenVault } from '../open-vault'

export function registerReviewIpc(vaults: OpenVault): void {
  const now = () => new Date()
  const creation = { now, newId: createId }

  ipcMain.handle(IPC_CHANNELS.showReview, (_event, input: unknown): ReviewState => {
    const deck = reviewDeck(input)
    const { parts } = vaults
    if (!parts) return { remaining: { today: 0, again: 0 }, card: null }
    return showReview({ index: parts.index, limits: parts.reviewLimits, now }, deck)
  })
  ipcMain.handle(
    IPC_CHANNELS.answerCard,
    (_event, cardId: unknown, lastReviewAt: unknown, input: unknown): Promise<AnswerOutcome> => {
      const answer = {
        cardId: text(cardId),
        lastReviewAt: lastReviewAt === null ? null : text(lastReviewAt),
        rating: rating(input),
      }
      return vaults.run((deps) => answerCard({ ...deps, ...creation }, answer))
    },
  )
  ipcMain.handle(IPC_CHANNELS.undoAnswer, (_event, input: unknown): Promise<UndoOutcome> => {
    const answerId = text(input)
    return vaults.run((deps) => undoAnswer({ ...deps, ...creation }, { answerId }))
  })
}

function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Texto inválido')
  return value
}

function reviewDeck(value: unknown): ReviewDeck {
  if (value !== 'today' && value !== 'again') throw new Error('Deck de revisão inválido')
  return value
}

function rating(value: unknown): Rating {
  if (value !== 1 && value !== 2 && value !== 3 && value !== 4) throw new Error('Nota inválida')
  return value
}
