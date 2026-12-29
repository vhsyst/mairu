import { describe, expect, it } from 'vitest'
import { createHighlightAnchor, locateHighlight, rangesOverlap } from './highlight-anchor'

function anchorOf(text: string, quote: string, occurrence = 0) {
  let start = text.indexOf(quote)
  for (let count = 0; count < occurrence; count++) start = text.indexOf(quote, start + 1)
  const anchor = createHighlightAnchor(text, { start, end: start + quote.length })
  if (!anchor) throw new Error('Trecho de teste inválido')
  return anchor
}

function locatedStart(text: string, anchor: ReturnType<typeof anchorOf>) {
  return locateHighlight(text, anchor)?.start ?? null
}

describe('createHighlightAnchor', () => {
  it('keeps the quote, the text around it and the position', () => {
    expect(anchorOf('The old man climbed the stairs.', 'climbed the stairs')).toEqual({
      quote: 'climbed the stairs',
      before: 'The old man ',
      after: '.',
      position: 12,
    })
  })

  it('leaves out spaces at the ends of the selection', () => {
    expect(anchorOf('The old man climbed.', ' old man ')).toMatchObject({ quote: 'old man', position: 4 })
  })

  it('refuses a selection without text', () => {
    expect(createHighlightAnchor('a \n b', { start: 1, end: 4 })).toBeNull()
    expect(createHighlightAnchor('abc', { start: 1, end: 1 })).toBeNull()
  })

  it('keeps up to 32 characters of context without splitting an emoji', () => {
    const anchor = anchorOf(`😀${'a'.repeat(30)} word ${'b'.repeat(30)}😀`, 'word')
    expect(anchor.before).toBe(`${'a'.repeat(30)} `)
    expect(anchor.after).toBe(` ${'b'.repeat(30)}`)
  })
})

describe('locateHighlight', () => {
  const text = 'The old man climbed the stairs. The light was on.'

  it('finds the quote after text is inserted before it', () => {
    const edited = `It was late at night. ${text}`
    expect(locateHighlight(edited, anchorOf(text, 'climbed the stairs'))).toEqual({ start: 34, end: 52 })
  })

  it('picks the repeated quote with the same context', () => {
    const repeated = 'A dog saw the cat run. A bird saw the cat sleep.'
    const edited = `Yesterday, a man saw the cat eat. ${repeated}`
    expect(locatedStart(edited, anchorOf(repeated, 'the cat', 1))).toBe(edited.lastIndexOf('the cat'))
    expect(locatedStart(edited, anchorOf(repeated, 'the cat', 0))).toBe(edited.indexOf('the cat run'))
  })

  it('uses the closest position when the context is the same', () => {
    const sentence = 'He said yes to everyone who was in the room. '
    const repeated = sentence.repeat(5)
    const anchor = anchorOf(repeated, 'yes', 2)
    expect(locatedStart(repeated, anchor)).toBe(repeated.indexOf('yes') + sentence.length * 2)
  })

  it('RN-32: reports a deleted quote', () => {
    expect(locateHighlight('The old man. The light was on.', anchorOf(text, 'climbed the stairs'))).toBeNull()
  })

  it('RN-32: does not jump to the same common word in another sentence', () => {
    const original = 'She opened the window. He closed the door.'
    expect(locateHighlight('He closed the door.', anchorOf(original, 'the'))).toBeNull()
  })

  it('RN-32: does not take part of a longer word for the quote', () => {
    expect(locateHighlight('We saw there a bird.', anchorOf('We saw the cat.', 'the'))).toBeNull()
  })

  it('keeps a single word when a neighbor word is still there', () => {
    expect(locatedStart('She climbed the tall stairs.', anchorOf('He climbed the stairs.', 'climbed'))).toBe(4)
  })

  it('accepts a phrase without its context only when it appears once', () => {
    const anchor = anchorOf('He gave up smoking.', 'gave up')
    expect(locatedStart('They never gave up.', anchor)).toBe(11)
    expect(locateHighlight('They never gave up. We gave up too.', anchor)).toBeNull()
  })

  it('ignores differences in spaces and line breaks', () => {
    const anchor = anchorOf('He ran.\nShe ran  too.', 'ran.\nShe ran')
    expect(anchor.quote).toBe('ran. She ran')
    expect(locateHighlight('He ran.\n\n  She ran too.', anchor)).toEqual({ start: 3, end: 18 })
  })

  it('RN-31: ranges overlap when they share a character, and not when they only touch', () => {
    expect(rangesOverlap({ start: 0, end: 5 }, { start: 4, end: 8 })).toBe(true)
    expect(rangesOverlap({ start: 2, end: 3 }, { start: 0, end: 9 })).toBe(true)
    expect(rangesOverlap({ start: 0, end: 5 }, { start: 5, end: 8 })).toBe(false)
    expect(rangesOverlap({ start: 5, end: 8 }, { start: 0, end: 5 })).toBe(false)
  })

  it('works in languages without spaces between words', () => {
    const original = '猫が好きです。'
    const edited = '私は猫が好きです。'
    expect(locatedStart(edited, anchorOf(original, '猫'))).toBe(2)
  })
})
