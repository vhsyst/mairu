import type { AnswerOutcome, Rating, ReviewDeck, UndoOutcome } from '../../../shared/ipc'

export const DECK_NAMES: Record<ReviewDeck, string> = { today: 'Deck do dia', again: 'Rever hoje' }

export const SKIP = 1

/** RN-16, na ordem das teclas. */
export const RATINGS: { rating: Rating; name: string; meaning: string }[] = [
  { rating: SKIP, name: 'Pular', meaning: 'Não lembrei' },
  { rating: 2, name: 'Difícil', meaning: 'Lembrei com muito esforço' },
  { rating: 3, name: 'Moderado', meaning: 'Lembrei com algum esforço' },
  { rating: 4, name: 'Fácil', meaning: 'Lembrei na hora' },
]

/** RN-17 */
export const HARD_HINT = 'Difícil também é ter lembrado. Se você esqueceu, use Pular.'

export const LOAD_ERROR = 'Não foi possível ler os cards da revisão. Feche o app e abra de novo.'
export const RECORD_ERROR =
  'Não foi possível salvar. Confira se há espaço no disco e se você pode gravar na pasta do vault.'

export function describeFailure(outcome: Exclude<AnswerOutcome | UndoOutcome, { status: 'saved' | 'undone' }>): string {
  if (outcome.status === 'changed-outside')
    return 'O card mudou ou já foi respondido em outro lugar, e esta resposta não foi gravada.'
  return `Nada foi gravado: o arquivo ${outcome.path} tem um problema. Corrija-o e tente de novo.`
}
