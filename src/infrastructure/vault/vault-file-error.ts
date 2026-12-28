import type { ProblemReason, VaultProblem } from '../../application/ports'
import { errorCode, isMissing } from './safe-write'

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

/** Erros sem código do sistema são falhas do próprio app e não viram problema do arquivo. */
export function toFileError(error: unknown): VaultFileError {
  if (error instanceof VaultFileError) return error
  if (isMissing(error)) return new VaultFileError('missing')
  if (errorCode(error) === 'UNKNOWN') throw error
  return new VaultFileError('unreadable', errorCode(error))
}
