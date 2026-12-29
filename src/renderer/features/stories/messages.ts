import type { BlockedByFile, PartHighlights, StoryRefusal, StoryStatus, StorySummary } from '../../../shared/ipc'
import { describeBlockedSave } from '../../components/failure-messages'

const REFUSALS: Record<Extract<StoryRefusal, { status: 'refused' }>['reason'], string> = {
  'empty-title': 'Escreva um título para a história.',
  'no-parts': 'A história precisa de pelo menos uma parte.',
  'empty-part': 'Toda parte precisa de texto ou de áudio. Preencha ou exclua a que está vazia.',
  'marker-in-text':
    'Um texto tem uma linha que começa com <!-- part:, que o app usa para separar as partes. Tire essa linha.',
  'audio-missing': 'Um dos áudios escolhidos não existe mais. Escolha outro.',
  'audio-unsupported': 'Um dos áudios é de um tipo não aceito. Use MP3, M4A, OGG, OPUS, WAV ou FLAC.',
}

export function describeSaveFailure(refusal: StoryRefusal): string {
  return refusal.status === 'refused' ? REFUSALS[refusal.reason] : describeBlockedSave(refusal)
}

export function describeStudyFailure(blocked: BlockedByFile): string {
  if (blocked.status === 'problem') return describeBlockedSave(blocked)
  return 'A história mudou ou já foi marcada em outro lugar, e nada foi gravado. Confira e tente de novo.'
}

export function describeUnread(unread: number): string {
  const missing = unread === 1 ? 'Falta 1 parte' : `Faltam ${unread.toLocaleString('pt-BR')} partes`
  return `${missing} para ler. Se concluir agora, você ainda pode reabrir a história depois.`
}

export const STATUS_NAMES: Record<StoryStatus, string> = {
  new: 'Não iniciada',
  reading: 'Em andamento',
  finished: 'Concluída',
}

export const LOAD_ERROR = 'Não foi possível ler as histórias. Feche o app e abra de novo.'

export function countParts(parts: number): string {
  return parts === 1 ? '1 parte' : `${parts.toLocaleString('pt-BR')} partes`
}

/** O convite do painel para a história recomendada. */
export function describePlace({ status, read, currentPart }: StorySummary): string {
  if (status === 'new') return countParts(read.length)
  if (status === 'finished') return 'Que tal ler de novo?'
  if (currentPart === null) return 'Você leu todas as partes.'
  return `Você parou na parte ${(currentPart + 1).toLocaleString('pt-BR')} de ${read.length.toLocaleString('pt-BR')}.`
}

export function countStories(stories: number): string {
  return stories === 1 ? '1 história' : `${stories.toLocaleString('pt-BR')} histórias`
}

export function describeProgress(read: readonly boolean[]): string {
  const done = read.filter(Boolean).length
  return `${done} de ${countParts(read.length)} ${done === 1 ? 'lida' : 'lidas'}`
}

/** O que acontece com os grifos de uma parte excluída (RN-32). Vazio se ela não tem nenhum. */
export function describeLostHighlights({ withNote, withoutNote }: PartHighlights): string {
  const sentences: string[] = []
  if (withNote === 1) sentences.push('1 nota dela vira um post-it da história, com o trecho citado.')
  if (withNote > 1)
    sentences.push(`${withNote.toLocaleString('pt-BR')} notas dela viram post-its da história, com o trecho citado.`)
  if (withoutNote === 1) sentences.push('1 grifo sem nota fica sem lugar.')
  if (withoutNote > 1) sentences.push(`${withoutNote.toLocaleString('pt-BR')} grifos sem nota ficam sem lugar.`)
  return sentences.join(' ')
}

export function describeDeletion(notes: number): string {
  const kept = 'Os decks ligados a ela continuam existindo.'
  if (notes === 0) return `A história e as suas partes vão para a lixeira do sistema. ${kept}`
  const count = notes === 1 ? '1 nota' : `${notes.toLocaleString('pt-BR')} notas`
  return `A história, as suas partes e ${count} vão para a lixeira do sistema. ${kept}`
}
