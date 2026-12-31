import type { FileProblem } from '../../../shared/ipc'
import type { Texts } from '../../components/language-store'

/** O motivo em linguagem simples, e o que fazer. */
export function describeFileProblem({ problems }: Texts, { reason, detail, sameId }: FileProblem): string {
  if (reason === 'duplicate-id' && sameId.length > 0) return problems.duplicateInOtherFile
  return problems.reasons[reason](detail)
}

/** Um arquivo do histórico pode ter várias linhas com problema. */
export const countFiles = (problems: readonly FileProblem[]) => new Set(problems.map(({ path }) => path)).size
