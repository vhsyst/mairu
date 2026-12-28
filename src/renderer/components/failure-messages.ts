import type { BlockedByFile } from '../../shared/ipc'

export function describeBlockedSave(blocked: BlockedByFile): string {
  if (blocked.status === 'problem')
    return `Nada foi gravado: o arquivo ${blocked.path} tem um problema. Corrija-o e tente de novo.`
  return 'O arquivo mudou fora do app, e nada foi gravado. Copie o seu texto, cancele e abra de novo.'
}

export function describeBlockedDeletion(blocked: BlockedByFile): string {
  if (blocked.status === 'problem')
    return `Nada foi excluído: o arquivo ${blocked.path} tem um problema. Corrija-o e tente de novo.`
  return 'Algo mudou fora do app, e nada foi excluído. Confira e tente de novo.'
}

export const SAVE_ERROR = 'Não foi possível salvar. Confira se há espaço no disco e se você pode gravar na pasta do vault.'
export const DELETE_ERROR = 'Não foi possível mover para a lixeira. Nada foi excluído.'
