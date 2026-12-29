import type { RenderedPart } from '../../shared/ipc'
import { text } from './input'

export function renderedParts(value: unknown): RenderedPart[] {
  if (!Array.isArray(value)) throw new Error('Textos inválidos')
  return value.map((part: RenderedPart) => ({ partId: text(part.partId), text: text(part.text) }))
}
