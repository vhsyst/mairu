import { describe, expect, it } from 'vitest'
import { createSlug } from './slug'

describe('createSlug', () => {
  it.each([
    ['The Lighthouse', 'the-lighthouse'],
    ['  Lição nº 3: "Olá!"  ', 'licao-n-3-ola'],
    ['a/b\\c:d*?', 'a-b-c-d'],
    ['灯台', ''],
  ])('RNF-16: turns %j into %j', (title, slug) => {
    expect(createSlug(title)).toBe(slug)
  })

  it('RNF-16: has at most 40 characters and never ends with a dash', () => {
    expect(createSlug(`${'a'.repeat(39)} bcd`)).toBe('a'.repeat(39))
    expect(createSlug('a'.repeat(60))).toHaveLength(40)
  })
})
