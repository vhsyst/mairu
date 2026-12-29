import type { HighlightDetails, SaveNoteOutcome } from '../../../shared/ipc'
import { describeBlockedSave } from '../../components/failure-messages'

const REFUSALS: Record<Extract<SaveNoteOutcome, { status: 'refused' }>['reason'], string> = {
  'empty-selection': 'Selecione um trecho do texto.',
  overlap: 'Este trecho já tem um grifo. Clique nele para abrir a nota.',
  'marker-in-text': 'O texto tem uma linha que o app usa para separar partes. Tire essa linha.',
}

export function describeNoteFailure(outcome: Exclude<SaveNoteOutcome, { status: 'saved' }>): string {
  return outcome.status === 'refused' ? REFUSALS[outcome.reason] : describeBlockedSave(outcome)
}

export const LOAD_ERROR = 'Não foi possível ler os grifos. Feche o app e abra de novo.'

/** `position` é a da parte na história, ou -1 se ela não existe mais. */
export function describePlace({ range, note }: HighlightDetails, position: number): string {
  const place = range ? `Parte ${position + 1}` : 'Trecho não encontrado'
  return note ? `${place} · Com nota` : place
}
