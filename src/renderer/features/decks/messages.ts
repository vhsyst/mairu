import type { DeckRefusal } from '../../../shared/ipc'

const REFUSALS: Record<Extract<DeckRefusal, { status: 'refused' }>['reason'], string> = {
  'empty-name': 'Escreva um nome para o deck.',
  'empty-card': 'Escreva a frente do card ou escolha um áudio.',
  'marker-in-text': 'A frente tem uma linha só com <!-- back -->, que o app usa para separar o verso. Tire essa linha.',
  'audio-missing': 'O áudio escolhido não existe mais. Escolha outro.',
  'audio-unsupported': 'Este tipo de áudio não é aceito. Use MP3, M4A, OGG, OPUS, WAV ou FLAC.',
}

export function describeSaveFailure(refusal: DeckRefusal): string {
  switch (refusal.status) {
    case 'refused':
      return REFUSALS[refusal.reason]
    case 'changed-outside':
      return 'O arquivo mudou fora do app, e nada foi gravado. Copie o seu texto, cancele e abra de novo.'
    case 'problem':
      return `Nada foi gravado: o arquivo ${refusal.path} tem um problema. Corrija-o e tente de novo.`
  }
}

export function describeDeleteFailure(refusal: DeckRefusal): string {
  if (refusal.status === 'problem')
    return `Nada foi excluído: o arquivo ${refusal.path} tem um problema. Corrija-o e tente de novo.`
  return 'Algo mudou fora do app, e nada foi excluído. Confira e tente de novo.'
}

export const SAVE_ERROR = 'Não foi possível salvar. Confira se há espaço no disco e se você pode gravar na pasta do vault.'
export const DELETE_ERROR = 'Não foi possível mover para a lixeira. Nada foi excluído.'
export const LOAD_ERROR = 'Não foi possível ler os decks. Feche o app e abra de novo.'

export function countCards(cards: number): string {
  return cards === 1 ? '1 card' : `${cards.toLocaleString('pt-BR')} cards`
}

/** `audio/climb-5a6b7c8d.mp3` vira `climb-5a6b7c8d.mp3`. */
export function audioName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}
