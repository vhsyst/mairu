import type { ProblemReason, VaultProblem } from '../../application/ports'

/** O conteúdo de um arquivo do vault não pode ser usado. Vira um item da lista de problemas. */
export class VaultFileError extends Error {
  readonly reason: ProblemReason
  readonly detail: string | null

  constructor(reason: ProblemReason, detail: string | null = null) {
    super(detail === null ? reason : `${reason}: ${detail}`)
    this.reason = reason
    this.detail = detail
  }

  toProblem(path: string): VaultProblem {
    return { path, reason: this.reason, detail: this.detail }
  }
}
