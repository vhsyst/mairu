import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { RenderedPart } from '../../../shared/ipc'
import { MarkdownText } from '../../components/MarkdownText'
import { PART_TEXT, partTextsIn, textOf } from './text-highlight'

/** O texto de cada parte como a leitura o mostraria, desenhado fora da página. */
export function renderPartTexts(parts: readonly { id: string; text: string }[]): RenderedPart[] {
  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    flushSync(() =>
      root.render(
        parts.map(({ id, text }, position) => (
          <div key={id} {...{ [PART_TEXT]: position }}>
            <MarkdownText>{text}</MarkdownText>
          </div>
        )),
      ),
    )
    const elements = partTextsIn(container)
    return parts.map(({ id }, position) => {
      const element = elements.get(position)
      // Um texto vazio por engano tiraria os grifos do lugar.
      if (!element) throw new Error(`Part not rendered: ${id}`)
      return { partId: id, text: textOf(element) }
    })
  } finally {
    root.unmount()
  }
}
