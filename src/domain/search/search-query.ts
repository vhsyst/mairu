/** Posições no texto recebido. `end` não entra no trecho. */
export interface TextRange {
  start: number
  end: number
}

export interface SearchWord {
  /** Sem maiúsculas nem acentos, como em `foldText`. Um "don't" vira "don t". */
  text: string
  /**
   * `prefix` vale do início de uma palavra: "clim" acha "climbed". `inside` vale em qualquer lugar, para o
   * japonês e o chinês, que não separam as palavras.
   */
  match: 'prefix' | 'inside'
}

/** Todas as palavras precisam aparecer. Vazia não acha nada. */
export type SearchQuery = readonly SearchWord[]

export interface Excerpt {
  text: string
  /** As palavras procuradas, em ordem e sem sobreposição. */
  matches: TextRange[]
}

const UNSPACED = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u
const MIN_LENGTH = 2
const EXCERPT_LENGTH = 140
/** Quanto do trecho vem antes da palavra. */
const EXCERPT_LEAD = 40

/** RN-63: sem maiúsculas nem acentos. O dakuten do japonês fica: `か` e `が` são letras diferentes. */
export function foldText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    // O sigma do fim da palavra.
    .replaceAll('ς', 'σ')
}

/** O que foi digitado vale como texto puro: aspas, `*` e `-` só separam palavras. */
export function parseSearch(input: string): SearchQuery {
  const words = foldText(input)
    .split(/\s+/)
    .flatMap((word): SearchWord[] => {
      if (UNSPACED.test(word)) return [{ text: word, match: 'inside' }]
      const text = (word.match(/[\p{L}\p{N}\p{M}]+/gu) ?? []).join(' ')
      return text ? [{ text, match: 'prefix' }] : []
    })
  const isShort = words.every(({ match }) => match === 'prefix') && words.map(({ text }) => text).join('').length < MIN_LENGTH
  return isShort ? [] : words
}

/** Quantas palavras da busca aparecem no texto. */
export const countWords = (text: string, query: SearchQuery): number => {
  const folded = foldText(text)
  return query.filter((word) => new RegExp(patternOf(word), 'u').test(folded)).length
}

export const hasEveryWord = (text: string, query: SearchQuery): boolean =>
  query.length > 0 && countWords(text, query) === query.length

/** Onde as palavras procuradas estão no texto. */
export function findMatches(text: string, query: SearchQuery): TextRange[] {
  if (query.length === 0) return []
  // A mais longa primeiro: com "a água", a segunda não pode perder para a primeira.
  const patterns = [...query].sort((a, b) => b.text.length - a.text.length).map(patternOf)
  const { value, offsets } = foldWithOffsets(text)
  return [...value.matchAll(new RegExp(patterns.join('|'), 'gu'))].map(({ 0: found, index }) => ({
    start: offsets[index]!,
    end: offsets[index + found.length] ?? text.length,
  }))
}

/** O texto em uma linha, em volta da primeira palavra achada. */
export function excerptOf(text: string, query: SearchQuery): Excerpt {
  const line = text.replace(/\s+/g, ' ').trim()
  const matches = findMatches(line, query)
  const [start, end] = windowOf(line, matches[0]?.start ?? 0)
  const before = start > 0 ? '…' : ''
  const shift = before.length - start
  return {
    text: `${before}${line.slice(start, end)}${end < line.length ? '…' : ''}`,
    matches: matches
      .filter((range) => range.start >= start && range.start < end)
      .map((range) => ({ start: range.start + shift, end: Math.min(range.end, end) + shift })),
  }
}

function windowOf(line: string, match: number): [start: number, end: number] {
  let start = 0
  if (match > EXCERPT_LEAD) {
    start = match - EXCERPT_LEAD
    // Começa em uma palavra inteira, se houver espaços.
    const space = line.indexOf(' ', start)
    if (space !== -1 && space < match) start = space + 1
  }
  let end = Math.min(line.length, start + EXCERPT_LENGTH)
  // Um emoji cortado ao meio viraria um caractere inválido.
  if (/[\uDC00-\uDFFF]/.test(line[start] ?? '')) start++
  if (/[\uDC00-\uDFFF]/.test(line[end] ?? '')) end--
  return [start, end]
}

function patternOf({ text, match }: SearchWord): string {
  if (match === 'inside') return text.replace(/[\\^$.*+?()[\]{}|/-]/g, (char) => `\\${char}`)
  return `(?<![\\p{L}\\p{N}])${text.replaceAll(' ', '[^\\p{L}\\p{N}]+')}`
}

const foldedChars = new Map<string, string>()

/** O mesmo que `foldText`, com a posição de onde veio cada caractere. */
function foldWithOffsets(text: string): { value: string; offsets: number[] } {
  let value = ''
  const offsets: number[] = []
  let position = 0
  for (const char of text) {
    let folded = foldedChars.get(char)
    if (folded === undefined) foldedChars.set(char, (folded = foldText(char)))
    value += folded
    for (let unit = 0; unit < folded.length; unit++) offsets.push(position)
    position += char.length
  }
  return { value, offsets }
}
