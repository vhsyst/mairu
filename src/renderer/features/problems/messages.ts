import type { FileProblem } from '../../../shared/ipc'

/** O motivo em linguagem simples, e o que fazer. */
export function describeFileProblem({ reason, detail, sameId }: FileProblem): string {
  switch (reason) {
    case 'git-conflict':
      return 'O git não conseguiu juntar duas mudanças deste arquivo. Abra-o, escolha o que fica e apague as linhas que começam com <<<<<<<, ======= e >>>>>>>.'
    case 'duplicate-id':
      return sameId.length > 0
        ? 'Outro arquivo tem o mesmo id, e o app não sabe qual usar. Fique com um deles e tire os outros da pasta do vault.'
        : `Duas partes desta história têm o mesmo id${detail ? ` (${detail})` : ''}. Troque o id de uma delas.`
    case 'invalid-encoding':
      return 'O arquivo não está em UTF-8. Abra-o em um editor de texto e salve com essa codificação.'
    case 'invalid-frontmatter':
      return 'O cabeçalho do arquivo, entre as linhas ---, está incompleto ou com erro. Corrija-o em um editor de texto.'
    case 'invalid-json':
      return 'O conteúdo não está no formato JSON. Corrija-o em um editor de texto.'
    case 'invalid-field':
      return `O campo ${detail ? `“${detail}” ` : ''}falta ou tem um valor que o app não entende. Corrija-o em um editor de texto.`
    case 'invalid-marker':
      return `O marcador de uma parte da história está com erro${detail ? `: ${detail}` : ''}. Corrija-o em um editor de texto.`
    case 'ambiguous-text':
      return 'O app não consegue ler este conteúdo sem risco de mudá-lo. Confira-o em um editor de texto.'
    case 'newer-format':
      return 'O arquivo foi criado por uma versão mais nova do Mairú. Atualize o app para usá-lo.'
    case 'missing':
      return 'O arquivo sumiu enquanto o app o lia. Volte a esta janela para o app conferir de novo.'
    case 'unreadable':
      return `O arquivo ou a pasta não pôde ser lido${detail ? ` (${detail})` : ''}. Confira se você tem permissão e se outro programa não o está usando.`
  }
}

/** Um arquivo do histórico pode ter várias linhas com problema. */
export const countFiles = (problems: readonly FileProblem[]) => new Set(problems.map(({ path }) => path)).size

export function describeCount(files: number): string {
  return files === 1 ? '1 arquivo com problema' : `${files.toLocaleString('pt-BR')} arquivos com problema`
}

export const LOAD_ERROR = 'Não foi possível verificar os problemas do vault. Feche o app e abra de novo.'
export const LOCATION_ERROR = 'Não foi possível abrir o local. O arquivo pode ter sido movido ou excluído.'
export const REBUILD_ERROR =
  'Não foi possível refazer o índice. Os arquivos do vault não mudaram. Confira o espaço em disco e tente de novo.'
