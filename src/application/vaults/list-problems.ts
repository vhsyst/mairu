import type { VaultIndexPort, VaultProblem } from '../ports'

export interface ListedProblem extends VaultProblem {
  /** Os outros arquivos com o mesmo id. Vazio em `duplicate-id` quer dizer que ele se repete no próprio arquivo. */
  sameId: string[]
}

/** Os arquivos que o app não consegue usar, na ordem do caminho (RN-52, RF-52). */
export function listProblems(index: Pick<VaultIndexPort, 'problems'>): ListedProblem[] {
  const problems = index.problems()
  const repeated = Map.groupBy(
    problems.filter(({ reason }) => reason === 'duplicate-id'),
    ({ detail }) => detail,
  )
  return problems.map((problem) => ({
    ...problem,
    sameId:
      problem.reason === 'duplicate-id'
        ? repeated.get(problem.detail)!.flatMap(({ path }) => (path === problem.path ? [] : [path]))
        : [],
  }))
}
