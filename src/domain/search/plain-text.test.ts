import { expect, it } from 'vitest'
import { plainText } from './plain-text'

it('removes the Markdown marks and keeps the text', () => {
  expect(plainText('# The **old** man\n\n> _climbed_ `the` ~~stairs~~')).toBe('The old man\n\nclimbed the stairs')
  expect(plainText('- one\n2. two\n\n---\n\n***three***')).toBe('one\ntwo\n\n\n\nthree')
  expect(plainText('**a *b* c**')).toBe('a b c')
  expect(plainText('See [the *site*](https://example.com) ![photo](x.png)')).toBe('See the site ')
})

it('keeps what only looks like a mark', () => {
  expect(plainText('2 * 3 * 4, snake_case_name and \\*real\\*')).toBe('2 * 3 * 4, snake_case_name and *real*')
  expect(plainText('-5 graus')).toBe('-5 graus')
})
