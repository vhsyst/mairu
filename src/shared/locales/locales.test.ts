import { expect, it } from 'vitest'
import { type Texts, textsOf } from '.'

const [pt, en, es, ja] = (['pt-BR', 'en', 'es', 'ja'] as const).map(textsOf) as [Texts, Texts, Texts, Texts]

it.each([
  [0, '0 cards', '0 cards', '0 tarjetas', '0枚のカード'],
  [1, '1 card', '1 card', '1 tarjeta', '1枚のカード'],
  [2, '2 cards', '2 cards', '2 tarjetas', '2枚のカード'],
  // O espanhol só separa os milhares a partir de cinco dígitos.
  [1234, '1.234 cards', '1,234 cards', '1234 tarjetas', '1,234枚のカード'],
  // O `Intl` tem uma forma própria para o milhão em português e espanhol.
  [1_000_000, '1.000.000 cards', '1,000,000 cards', '1.000.000 tarjetas', '1,000,000枚のカード'],
])('RNF-13: counts %i cards in each language', (cards, portuguese, english, spanish, japanese) => {
  expect(pt.cards.count(cards)).toBe(portuguese)
  expect(en.cards.count(cards)).toBe(english)
  expect(es.cards.count(cards)).toBe(spanish)
  expect(ja.cards.count(cards)).toBe(japanese)
})

it('RNF-13: writes a day in each language, without the time zone changing it', () => {
  expect(pt.format.day('2026-12-01')).toBe('01/12/2026')
  expect(en.format.day('2026-12-01')).toBe('Dec 1, 2026')
  expect(es.format.day('2026-12-01')).toBe('01/12/2026')
  expect(ja.format.day('2026-12-01')).toBe('2026年12月1日')
})

it('RNF-13: agrees the whole sentence with the number', () => {
  expect(pt.stories.progress(1, 3)).toBe('1 de 3 partes lida')
  expect(pt.stories.progress(2, 3)).toBe('2 de 3 partes lidas')
  expect(pt.stories.unread(1)).toMatch(/^Falta 1 parte para ler/)
  expect(pt.stories.unread(2)).toMatch(/^Faltam 2 partes para ler/)
  expect(es.stories.progress(1, 3)).toBe('1 de 3 partes leída')
  expect(en.listening.duration(95)).toBe('1 h 35 min')
  expect(ja.listening.duration(95)).toBe('1時間35分')
})
