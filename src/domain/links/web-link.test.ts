import { expect, it } from 'vitest'
import { isWebLink } from './web-link'

it.each(['https://exemplo.com/a?b=1#c', 'http://exemplo.com', 'HTTPS://EXEMPLO.COM'])('RN-44: accepts %s', (link) => {
  expect(isWebLink(link)).toBe(true)
})

it.each(['', 'exemplo.com', 'file:///C:/a.exe', 'javascript:alert(1)', 'mailto:a@b.c', 'https://', 'https:exemplo.com', 'https://a b', 'https://a\nb'])(
  'RN-44: refuses %j',
  (link) => {
    expect(isWebLink(link)).toBe(false)
  },
)
