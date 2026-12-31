import { describe, expect, it } from 'vitest'
import { countWords, excerptOf, findMatches, hasEveryWord, parseSearch } from './search-query'

const found = (text: string, search: string) =>
  findMatches(text, parseSearch(search)).map(({ start, end }) => text.slice(start, end))

describe('parseSearch', () => {
  it('RN-63: ignores case and accents', () => {
    expect(parseSearch(' LIÇÃO  de ')).toEqual([
      { text: 'licao', match: 'prefix' },
      { text: 'de', match: 'prefix' },
    ])
  })

  it('takes quotes, * and - as plain text', () => {
    expect(parseSearch('"don\'t" -stop* AND')).toEqual([
      { text: 'don t', match: 'prefix' },
      { text: 'stop', match: 'prefix' },
      { text: 'and', match: 'prefix' },
    ])
    for (const search of ['', '  ', '"', '*', '- "*"', '()']) expect(parseSearch(search)).toEqual([])
  })

  it('needs two letters, or one in Japanese or Chinese', () => {
    expect(parseSearch('a')).toEqual([])
    expect(parseSearch('駅')).toEqual([{ text: '駅', match: 'inside' }])
  })
})

describe('findMatches', () => {
  it('finds from the start of a word, and never in the middle', () => {
    expect(found('He climbed. Climbing, unclimbed', 'climb')).toEqual(['climb', 'Climb'])
    expect(found('Lição, LICAO e li\u00e7a\u0303o', 'licao')).toEqual(['Lição', 'LICAO', 'li\u00e7a\u0303o'])
    expect(found('Don’t stop', "don't")).toEqual(['Don’t'])
  })

  it('finds Japanese anywhere, and tells か from が', () => {
    expect(found('駅で電車を待つ', '電車')).toEqual(['電車'])
    expect(found('かがか', 'か')).toEqual(['か', 'か'])
  })

  it('keeps the positions after an emoji or a letter that grows', () => {
    expect(found('🙂 İzmir straße água', 'agua')).toEqual(['água'])
  })

  it('needs every word, in any order', () => {
    expect(hasEveryWord('the old man', parseSearch('man old'))).toBe(true)
    expect(hasEveryWord('the old man', parseSearch('man young'))).toBe(false)
    expect(countWords('the old man', parseSearch('man young'))).toBe(1)
    expect(hasEveryWord('the old man', [])).toBe(false)
  })
})

describe('excerptOf', () => {
  it('shows one line around the first match, with its positions', () => {
    const text = `${'word '.repeat(60)}\n\nthe stairs ${'word '.repeat(60)}`
    const excerpt = excerptOf(text, parseSearch('stairs'))
    expect(excerpt.text).toMatch(/^…word .* the stairs word .*…$/)
    expect(excerpt.text.length).toBeLessThan(150)
    expect(excerpt.matches.map(({ start, end }) => excerpt.text.slice(start, end))).toEqual(['stairs'])
  })

  it('shows a short text whole', () => {
    expect(excerptOf('The  stairs', parseSearch('stairs'))).toEqual({
      text: 'The stairs',
      matches: [{ start: 4, end: 10 }],
    })
  })
})
