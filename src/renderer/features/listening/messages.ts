import type { SaveSessionOutcome } from '../../../shared/ipc'
import { describeBlockedSave } from '../../components/failure-messages'

type Refusal = Exclude<SaveSessionOutcome, { status: 'saved' }>

const REFUSALS: Record<Extract<Refusal, { status: 'refused' }>['reason'], string> = {
  'empty-session': 'Escreva um título ou um link.',
  'invalid-link': 'O link precisa ser um endereço completo, começando com http:// ou https://.',
  'invalid-date': 'Escolha uma data válida.',
  'future-date': 'A data não pode ser no futuro.',
  'invalid-minutes': 'Escreva a duração em minutos, com um número inteiro a partir de 1.',
  'invalid-comprehension': 'Escolha a compreensão, de 1 a 5.',
  'marker-in-text': 'O texto não pode ser gravado como está. Mude-o e tente de novo.',
}

export function describeSaveFailure(refusal: Refusal): string {
  return refusal.status === 'refused' ? REFUSALS[refusal.reason] : describeBlockedSave(refusal)
}

export type SessionField = 'title' | 'link' | 'minutes' | 'date'

/** Os campos a corrigir. A compreensão não tem borda: o aviso basta. */
export function invalidFields(refusal: Refusal): SessionField[] {
  if (refusal.status !== 'refused') return []
  switch (refusal.reason) {
    case 'empty-session':
      return ['title', 'link']
    case 'invalid-link':
      return ['link']
    case 'invalid-minutes':
      return ['minutes']
    case 'invalid-date':
    case 'future-date':
      return ['date']
    default:
      return []
  }
}

export const LOAD_ERROR = 'Não foi possível ler as sessões de MAR. Feche o app e abra de novo.'

/** 95 vira `1 h 35 min`. */
export function formatMinutes(total: number): string {
  const [hours, minutes] = [Math.floor(total / 60), total % 60]
  if (hours === 0) return `${minutes} min`
  const hoursText = `${hours.toLocaleString('pt-BR')} h`
  return minutes === 0 ? hoursText : `${hoursText} ${minutes} min`
}

/** `2026-12-28` vira `28/12/2026`. Sem `Date`, para o fuso não mudar o dia. */
export function formatDay(day: string): string {
  return day.split('-').reverse().join('/')
}

export function countSessions(sessions: number): string {
  return sessions === 1 ? '1 sessão' : `${sessions.toLocaleString('pt-BR')} sessões`
}
