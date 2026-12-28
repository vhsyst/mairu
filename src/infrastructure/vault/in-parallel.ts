const LIMIT = 32

/** Executa `action` para cada valor, com algumas ao mesmo tempo, e mantém a ordem dos resultados. */
export async function inParallel<T, R>(values: readonly T[], action: (value: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(values.length)
  let next = 0
  const run = async () => {
    while (next < values.length) {
      const index = next++
      results[index] = await action(values[index]!)
    }
  }
  await Promise.all(Array.from({ length: LIMIT }, run))
  return results
}
