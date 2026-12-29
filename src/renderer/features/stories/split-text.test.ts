import { describe, expect, it } from 'vitest'
import { splitText } from './split-text'

describe('splitText', () => {
  it('RF-08: makes one part of each block between blank lines', () => {
    expect(splitText('One.\nStill one.\n\nTwo.\n\n\n \t\nThree.\n')).toEqual(['One.\nStill one.', 'Two.', 'Three.'])
  })

  it('RF-08: accepts Windows line endings and ignores blank text', () => {
    expect(splitText('\r\n\r\nOne.\r\n\r\nTwo.')).toEqual(['One.', 'Two.'])
    expect(splitText(' \n\n ')).toEqual([])
  })
})
