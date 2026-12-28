import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import type { HighlightAnchor } from '../../../shared/ipc'
import { paintHighlight, readSelection } from '../notes/text-highlight'

// Descartável: prova técnica da T-03. Sai na etapa 3, com os grifos de verdade.
const HIGHLIGHT_NAME = 'note'
const SAMPLE = `The old man **climbed** the stairs.

The light was already on. He opened the door, and the wind closed the window.`

export function HighlightTestPage() {
  const textRef = useRef<HTMLDivElement>(null)
  const [markdown, setMarkdown] = useState(SAMPLE)
  const [anchor, setAnchor] = useState<HighlightAnchor | null>(null)
  const [message, setMessage] = useState('Selecione um trecho e clique em Grifar.')

  useEffect(() => {
    const root = textRef.current
    if (!root || !anchor) return
    let active = true
    window.mairu.highlightTest.locate(root.textContent, anchor).then(
      (range) => {
        if (!active) return
        paintHighlight(HIGHLIGHT_NAME, root, range)
        setMessage(range ? `Grifado: “${anchor.quote}”` : `O trecho “${anchor.quote}” foi apagado.`)
      },
      () => active && setMessage('Não foi possível procurar o grifo.'),
    )
    return () => {
      active = false
    }
  }, [markdown, anchor])

  useEffect(() => () => void CSS.highlights.delete(HIGHLIGHT_NAME), [])

  async function highlightSelection() {
    const root = textRef.current
    const range = root && readSelection(root)
    if (!range) {
      setMessage('Selecione um trecho do texto.')
      return
    }
    try {
      const created = await window.mairu.highlightTest.create(root.textContent, range)
      if (!created) {
        setMessage('Selecione um trecho do texto.')
        return
      }
      setAnchor(created)
      window.getSelection()?.removeAllRanges()
    } catch {
      setMessage('Não foi possível grifar.')
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 p-6 text-stone-900">
      <h1 className="text-2xl font-semibold">Teste de grifo</h1>
      <label className="flex flex-col gap-1">
        Markdown
        <textarea
          value={markdown}
          rows={8}
          onChange={(event) => setMarkdown(event.target.value)}
          className="rounded border border-stone-400 p-3 font-mono"
        />
      </label>
      <div ref={textRef} className="flex flex-col gap-3 text-lg">
        <Markdown>{markdown}</Markdown>
      </div>
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => void highlightSelection()}
        className="rounded bg-stone-900 px-4 py-2 text-white"
      >
        Grifar
      </button>
      <p role="status">{message}</p>
    </main>
  )
}
