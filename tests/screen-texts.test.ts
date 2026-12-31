import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const RENDERER = join(import.meta.dirname, '../src/renderer')

/** O nome do app e o de cada idioma no próprio idioma são iguais em todas as telas. */
const FIXED = ['Mairú']
const TEXT_PROPS = 'aria-label|aria-valuetext|title|placeholder|alt|label|legend|tag|empty|description|name'

/** Textos entre marcações e em propriedades lidas pelo usuário. */
function fixedTextsIn(source: string): string[] {
  const between = [...source.matchAll(/[^=\s]>\s*([^<>{}()=;]*\p{L}{2,}[^<>{}()=;]*)\s*<\//gu)]
  const props = [...source.matchAll(new RegExp(`\\s(?:${TEXT_PROPS})="([^"]*\\p{Lu}[^"]*|[^"]*\\s[^"]*)"`, 'gu'))]
  return [...between, ...props].map(([, text]) => text!.trim()).filter((text) => !FIXED.includes(text))
}

it('RN-57: finds a text written straight into a screen', () => {
  expect(fixedTextsIn('<p className="x">\n  Bom estudo!\n</p>')).toEqual(['Bom estudo!'])
  expect(fixedTextsIn('<Button aria-label="Fechar aviso" />')).toEqual(['Fechar aviso'])
  expect(fixedTextsIn('<p>{t.common.save}</p>')).toEqual([])
})

it('RN-57: every text on the screens comes from src/shared/locales', () => {
  const files = readdirSync(RENDERER, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.tsx'))
  expect(files.length).toBeGreaterThan(40)
  const found = files.flatMap((file) =>
    fixedTextsIn(readFileSync(join(RENDERER, file), 'utf8')).map((text) => `${file}: ${text}`),
  )
  expect(found).toEqual([])
})
