import type { CreateVaultOutcome, VaultOpenProblem, VaultProgress } from '../../../shared/ipc'

export function describeProblem({ reason, detail }: VaultOpenProblem): string {
  switch (reason) {
    case 'folder-missing':
      return 'A pasta não foi encontrada. Se ela fica em um pendrive ou outro disco, conecte-o e tente de novo.'
    case 'not-a-vault':
      return 'Esta pasta não é um vault: falta o arquivo mairu.json.'
    case 'git-conflict':
      return 'O arquivo mairu.json tem um conflito do git. Resolva o conflito e tente de novo.'
    case 'newer-format':
      return 'Este vault foi criado por uma versão mais nova do Mairú. Atualize o app para abri-lo.'
    case 'invalid-settings':
      return `O arquivo mairu.json tem um erro${detail ? ` no campo ${detail}` : ''}. Corrija-o e tente de novo.`
    case 'unreadable':
      return `O arquivo mairu.json não pôde ser lido${detail ? ` (${detail})` : ''}.`
    case 'unexpected':
      return `Algo deu errado${detail ? `: ${detail}` : '.'}`
  }
}

type RefusalReason = Extract<CreateVaultOutcome, { status: 'refused' }>['reason']

export const REFUSAL_MESSAGES: Record<RefusalReason, string> = {
  'empty-name': 'Escreva um nome para o vault.',
  'folder-missing': 'A pasta escolhida não existe mais. Escolha outra.',
  'folder-occupied': 'A pasta já tem outros arquivos. Escolha uma pasta vazia.',
  'already-a-vault': 'Esta pasta já é um vault. Use “Abrir pasta” para abri-la.',
}

export function describeProgress(progress: VaultProgress | null): string {
  if (!progress) return 'Verificando os arquivos…'
  const action = progress.phase === 'reading' ? 'Lendo os arquivos' : 'Calculando as revisões'
  return `${action}: ${progress.done.toLocaleString('pt-BR')} de ${progress.total.toLocaleString('pt-BR')}`
}
