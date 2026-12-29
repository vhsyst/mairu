/** O que vem da tela é conferido antes de ser usado. */
export function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Texto inválido')
  return value
}

export function boolean(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('Valor inválido')
  return value
}

export function number(value: unknown): number {
  if (typeof value !== 'number') throw new Error('Número inválido')
  return value
}
