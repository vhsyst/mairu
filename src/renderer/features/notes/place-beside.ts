interface Size {
  width: number
  height: number
}

type Area = Pick<DOMRect, 'left' | 'top' | 'bottom'>

const GAP = 10
const MARGIN = 16

/**
 * Onde pôr um popup ao lado de um trecho: do lado preferido, do outro se não couber, e sempre dentro da
 * janela, mesmo que precise cobrir o trecho.
 */
export function placeBeside(
  anchor: Area,
  popup: Size,
  viewport: Size,
  prefer: 'above' | 'below',
): { left: number; top: number } {
  const above = anchor.top - GAP - popup.height
  const below = anchor.bottom + GAP
  const lowest = viewport.height - MARGIN - popup.height
  const fits = (top: number) => top >= MARGIN && top <= lowest
  const [first, second] = prefer === 'above' ? [above, below] : [below, above]
  return {
    left: clamp(anchor.left, viewport.width - MARGIN - popup.width),
    top: clamp(!fits(first) && fits(second) ? second : first, lowest),
  }
}

function clamp(value: number, highest: number): number {
  return Math.max(MARGIN, Math.min(value, highest))
}
