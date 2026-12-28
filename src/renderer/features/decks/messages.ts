import type { DeckRefusal } from '../../../shared/ipc'
import { describeBlockedSave } from '../../components/failure-messages'

const REFUSALS: Record<Extract<DeckRefusal, { status: 'refused' }>['reason'], string> = {
  'empty-name': 'Escreva um nome para o deck.',
  'empty-card': 'Escreva a frente do card ou escolha um áudio.',
  'marker-in-text': 'A frente tem uma linha só com <!-- back -->, que o app usa para separar o verso. Tire essa linha.',
  'audio-missing': 'O áudio escolhido não existe mais. Escolha outro.',
  'audio-unsupported': 'Este tipo de áudio não é aceito. Use MP3, M4A, OGG, OPUS, WAV ou FLAC.',
}

export function describeSaveFailure(refusal: DeckRefusal): string {
  return refusal.status === 'refused' ? REFUSALS[refusal.reason] : describeBlockedSave(refusal)
}

export const LOAD_ERROR = 'Não foi possível ler os decks. Feche o app e abra de novo.'

export function countCards(cards: number): string {
  return cards === 1 ? '1 card' : `${cards.toLocaleString('pt-BR')} cards`
}

/** `audio/climb-5a6b7c8d.mp3` vira `climb-5a6b7c8d.mp3`. */
export function audioName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}
