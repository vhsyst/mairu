import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Markdown from 'react-markdown'
import { describe, expect, it } from 'vitest'
import { createHighlightAnchor, locateHighlight } from '../src/domain/notes/highlight-anchor'

/** O texto que a tela mostra, sem as tags. */
function renderText(markdown: string): string {
  return renderToStaticMarkup(createElement(Markdown, null, markdown)).replace(/<[^>]+>/g, '')
}

function highlightAfterEdit(original: string, quote: string, edited: string): string | null {
  const text = renderText(original)
  const start = text.indexOf(quote)
  if (start === -1) throw new Error('Trecho ausente no texto original')
  const anchor = createHighlightAnchor(text, { start, end: start + quote.length })
  const editedText = renderText(edited)
  const range = anchor && locateHighlight(editedText, anchor)
  return range && editedText.slice(range.start, range.end)
}

describe('highlight on rendered Markdown', () => {
  const plain = 'The old man climbed the stairs.'
  const bold = 'The old man **climbed** the stairs.'
  const quote = 'man climbed the'

  it('finds a quote with bold in the middle', () => {
    expect(highlightAfterEdit(bold, quote, `It was *late*.\n\n${bold}`)).toBe(quote)
  })

  it('finds a quote after bold is added or removed', () => {
    expect(highlightAfterEdit(plain, quote, bold)).toBe(quote)
    expect(highlightAfterEdit(bold, quote, plain)).toBe(quote)
  })

  it('finds a quote that spans two paragraphs', () => {
    const original = 'He ran home.\n\nShe stayed there.'
    expect(highlightAfterEdit(original, 'home.\nShe', `# Night\n\n${original}`)).toBe('home.\nShe')
  })

  it('RN-32: reports a deleted quote', () => {
    expect(highlightAfterEdit(bold, quote, 'The old man slept.')).toBeNull()
  })
})
