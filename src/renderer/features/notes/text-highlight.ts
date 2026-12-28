import type { TextRange } from '../../../shared/ipc'

/** Posições da seleção atual no texto de `root`, ou `null` se ela estiver fora dele. */
export function readSelection(root: HTMLElement): TextRange | null {
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null
  const selected = selection.getRangeAt(0)
  if (!selected.intersectsNode(root)) return null

  // A seleção pode passar das bordas, por exemplo com três cliques no último parágrafo.
  const inside = document.createRange()
  inside.selectNodeContents(root)
  if (selected.compareBoundaryPoints(Range.START_TO_START, inside) > 0) {
    inside.setStart(selected.startContainer, selected.startOffset)
  }
  if (selected.compareBoundaryPoints(Range.END_TO_END, inside) < 0) {
    inside.setEnd(selected.endContainer, selected.endOffset)
  }

  const preceding = document.createRange()
  preceding.selectNodeContents(root)
  preceding.setEnd(inside.startContainer, inside.startOffset)
  const start = preceding.toString().length
  return { start, end: start + inside.toString().length }
}

/** Pinta o trecho sem alterar a página. O estilo é `::highlight(name)`; `null` apaga a pintura. */
export function paintHighlight(name: string, root: HTMLElement, range: TextRange | null): void {
  const domRange = range && toDomRange(root, range)
  if (domRange) CSS.highlights.set(name, new Highlight(domRange))
  else CSS.highlights.delete(name)
}

function toDomRange(root: HTMLElement, { start, end }: TextRange): Range | null {
  const result = document.createRange()
  const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let offset = 0
  let started = false
  while (nodes.nextNode()) {
    const node = nodes.currentNode as Text
    if (!started && start < offset + node.length) {
      result.setStart(node, start - offset)
      started = true
    }
    if (started && end <= offset + node.length) {
      result.setEnd(node, end - offset)
      return result
    }
    offset += node.length
  }
  return null
}
