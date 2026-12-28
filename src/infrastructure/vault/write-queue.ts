/** Executa uma ação por vez, na ordem dos pedidos. Uma falha não impede as seguintes. */
export function createWriteQueue(): <T>(action: () => Promise<T>) => Promise<T> {
  let last: Promise<unknown> = Promise.resolve()
  return (action) => {
    const result = last.then(action)
    last = result.catch(() => undefined)
    return result
  }
}
