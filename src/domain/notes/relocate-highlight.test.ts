import { describe, expect, it } from 'vitest'
import { createHighlightAnchor } from './highlight-anchor'
import type { HighlightNote } from './note'
import { relocateHighlight } from './relocate-highlight'

const TEXT = 'The old man climbed the stairs.'

function highlightOf(quote: string, note = '', text = TEXT): HighlightNote {
  const start = text.indexOf(quote)
  const anchor = createHighlightAnchor(text, { start, end: start + quote.length })
  if (!anchor) throw new Error('Trecho de teste inválido')
  const created = '2026-12-28T10:00:00-03:00'
  return { id: 'n1m2b3v4c5x6', type: 'highlight', part: 'p7x2m4k8q1za', anchor, color: 'yellow', created, text: note }
}

describe('relocateHighlight', () => {
  it('changes nothing while the quote and the text around it are the same', () => {
    expect(relocateHighlight(highlightOf('old man', 'Note.'), TEXT)).toBeNull()
  })

  it('updates the anchor of a quote that moved, with and without a note', () => {
    for (const note of ['', 'Note.']) {
      const highlight = highlightOf('old man', note)
      expect(relocateHighlight(highlight, `At night. ${TEXT}`)).toEqual({
        ...highlight,
        anchor: { quote: 'old man', before: 'At night. The ', after: ' climbed the stairs.', position: 14 },
      })
    }
  })

  it('RN-32: turns a note into a sticky note when its quote or its part is gone', () => {
    const highlight = highlightOf('old man', '**old** here')
    const sticky = { id: highlight.id, type: 'sticky', created: highlight.created, text: '> old man\n\n**old** here' }
    expect(relocateHighlight(highlight, 'She slept.')).toEqual(sticky)
    expect(relocateHighlight(highlight, null)).toEqual(sticky)
  })

  it('RN-32: leaves a highlight without a note as it is when its quote is gone', () => {
    expect(relocateHighlight(highlightOf('old man'), 'She slept.')).toBeNull()
    expect(relocateHighlight(highlightOf('old man', ' \n'), null)).toBeNull()
  })

  it.each([
    ['2 * 3 * 4 [a] <b> &amp; `c` \\', '2 \\* 3 \\* 4 \\[a\\] \\<b> \\&amp; \\`c\\` \\\\'],
    ['1. One', '1\\. One'],
    ['# One', '\\# One'],
    ['- One - two', '\\- One - two'],
  ])('RN-32: quotes %s as plain text', (quote, escaped) => {
    expect(relocateHighlight(highlightOf(quote, 'Note.', quote), null)?.text).toBe(`> ${escaped}\n\nNote.`)
  })
})
