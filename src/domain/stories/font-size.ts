/** Tamanho do texto das histórias, em px (RF-14). */
export const DEFAULT_FONT_SIZE = 20
const SMALLEST = 16
const LARGEST = 32
const STEP = 2

export type FontSizeChange = 'increase' | 'decrease' | 'reset'

export function changeFontSize(size: number, change: FontSizeChange): number {
  if (change === 'reset') return DEFAULT_FONT_SIZE
  return Math.min(Math.max(size + (change === 'increase' ? STEP : -STEP), SMALLEST), LARGEST)
}

export function isFontSize(value: unknown): value is number {
  return typeof value === 'number' && value >= SMALLEST && value <= LARGEST
}
