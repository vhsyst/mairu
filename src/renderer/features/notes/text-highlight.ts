import type { TextRange } from '../../../shared/ipc'

/** Marca o elemento com o texto de uma parte. O valor é a posição dela na história. */
export const PART_TEXT = 'data-part-text'

export interface SelectedText {
  /** A posição da parte na história. */
  position: number
  text: string
  /** Sem os espaços das pontas. */
  range: TextRange
}

/** Os elementos com o texto das partes, pela posição de cada uma. As que só têm áudio não aparecem. */
export function partTextsIn(container: HTMLElement): Map<number, HTMLElement> {
  const elements = container.querySelectorAll<HTMLElement>(`[${PART_TEXT}]`)
  return new Map([...elements].map((element) => [Number(element.getAttribute(PART_TEXT)), element]))
}

/** O texto a que as posições dos grifos se referem. */
export function textOf(root: HTMLElement): string {
  return textNodesOf(root)
    .map(({ data }) => data)
    .join('')
}

/** O que está selecionado, se for texto de uma única parte (RN-31). */
export function readSelection(container: HTMLElement): SelectedText | null {
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null
  const selected = selection.getRangeAt(0)

  const found: SelectedText[] = []
  for (const [position, root] of partTextsIn(container)) {
    if (!selected.intersectsNode(root)) continue
    const text = textOf(root)
    const start = offsetOf(root, selected.startContainer, selected.startOffset)
    const end = offsetOf(root, selected.endContainer, selected.endOffset)
    const inside = text.slice(start, end)
    // Três cliques no último parágrafo levam o fim da seleção até a parte seguinte, sem pegar o texto dela.
    if (inside.trim() === '') continue
    const range = { start: start + inside.length - inside.trimStart().length, end: start + inside.trimEnd().length }
    found.push({ position, text, range })
  }
  return found.length === 1 ? found[0]! : null
}

/** Um `Range` por pedaço de texto, para o clique não valer no espaço vazio ao lado de um parágrafo. */
export function toDomRanges(root: HTMLElement, { start, end }: TextRange): Range[] {
  const ranges: Range[] = []
  let offset = 0
  for (const node of textNodesOf(root)) {
    const from = Math.max(start - offset, 0)
    const to = Math.min(end - offset, node.length)
    if (from < to) {
      const range = document.createRange()
      range.setStart(node, from)
      range.setEnd(node, to)
      ranges.push(range)
    }
    offset += node.length
  }
  return ranges
}

/** Pinta os trechos sem alterar a página. O estilo é `::highlight(name)`; sem trechos, apaga a pintura. */
export function paintHighlights(name: string, ranges: readonly Range[]): void {
  if (ranges.length === 0) return void CSS.highlights.delete(name)
  const highlight = new Highlight(...ranges)
  // Uma palavra achada dentro de um grifo aparece por cima dele.
  if (name === 'found') highlight.priority = 1
  CSS.highlights.set(name, highlight)
}

/** A área que os trechos ocupam na janela, ou `null` se eles não estão mais na página. */
export function areaOf(ranges: readonly Range[]): DOMRect | null {
  const rects = visibleRects(ranges)
  if (rects.length === 0) return null
  const left = Math.min(...rects.map((rect) => rect.left))
  const top = Math.min(...rects.map((rect) => rect.top))
  const right = Math.max(...rects.map((rect) => rect.right))
  const bottom = Math.max(...rects.map((rect) => rect.bottom))
  return new DOMRect(left, top, right - left, bottom - top)
}

/** Um grifo pintado não é um elemento da página: o clique é achado pela posição. */
export function containsPoint(ranges: readonly Range[], x: number, y: number): boolean {
  return visibleRects(ranges).some(({ left, right, top, bottom }) => x >= left && x <= right && y >= top && y <= bottom)
}

function visibleRects(ranges: readonly Range[]): DOMRect[] {
  return ranges.flatMap((range) => [...range.getClientRects()]).filter(({ width, height }) => width > 0 && height > 0)
}

/** Sem os avisos de falha de um link, que não fazem parte do texto. */
function textNodesOf(root: HTMLElement): Text[] {
  const nodes: Text[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (!node.parentElement?.closest('[role=alert]')) nodes.push(node)
  }
  return nodes
}

/** Quantos caracteres do texto de `root` vêm antes do ponto. Fora de `root`, é o começo ou o fim do texto. */
function offsetOf(root: HTMLElement, container: Node, offset: number): number {
  const point = document.createRange()
  point.setStart(container, offset)
  let length = 0
  for (const node of textNodesOf(root)) {
    if (node === container) return length + offset
    if (point.comparePoint(node, 0) >= 0) break
    length += node.length
  }
  return length
}
