/** O que é guardado de um grifo. Tudo se refere ao texto renderizado, com espaços seguidos contados como um. */
export interface HighlightAnchor {
  quote: string
  before: string
  after: string
  position: number
}

/** Posições no texto recebido, sem o ajuste de espaços. `end` não entra no trecho. */
export interface TextRange {
  start: number
  end: number
}

const CONTEXT_LENGTH = 32
// Letra ou número de escritas que separam palavras com espaço.
const SPACED_LETTER =
  /[[\p{L}\p{M}\p{N}]--[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]]/v
// O idioma não muda a separação das palavras; fixo para não depender do sistema.
const wordSegmenter = new Intl.Segmenter('en', { granularity: 'word' })

/** Grifos não se sobrepõem (RN-31). Encostados, eles são aceitos. */
export function rangesOverlap(a: TextRange, b: TextRange): boolean {
  return a.start < b.end && b.start < a.end
}

/** O trecho sem os espaços das pontas, ou `null` se ele só tiver espaços. */
export function trimRange(text: string, { start, end }: TextRange): TextRange | null {
  const selected = text.slice(start, end)
  if (selected.trim() === '') return null
  return {
    start: start + (selected.length - selected.trimStart().length),
    end: start + selected.trimEnd().length,
  }
}

/** Cria a âncora do trecho selecionado, ou `null` se ele só tiver espaços. */
export function createHighlightAnchor(text: string, range: TextRange): HighlightAnchor | null {
  const trimmed = trimRange(text, range)
  if (!trimmed) return null

  const { start, end } = trimmed
  const { value, offsets } = collapseSpaces(text)
  const position = offsets.findIndex((offset) => offset >= start)
  const next = offsets.findIndex((offset) => offset >= end)
  const quoteEnd = next === -1 ? value.length : next
  return {
    quote: value.slice(position, quoteEnd),
    ...contextOf(value, position, quoteEnd),
    position,
  }
}

/** Reencontra o trecho depois de uma edição, ou `null` se ele foi apagado (RN-32). */
export function locateHighlight(text: string, anchor: HighlightAnchor): TextRange | null {
  const quote = collapseSpaces(anchor.quote).value.trim()
  if (quote === '') return null

  const { value, offsets } = collapseSpaces(text)
  const candidates = positionsOf(value, quote)
    .map((position) => ({ position, ...contextOf(value, position, position + quote.length) }))
    .filter((candidate) => !cutsNewWord(quote, anchor, candidate))

  const inContext = candidates.filter((candidate) => sharesNeighbor(anchor, candidate))
  // Sem nada igual em volta, só uma frase única é confiável: "the" existe em todo lugar.
  const isUniquePhrase = candidates.length === 1 && wordsOf(quote).length >= 2
  const accepted = inContext.length > 0 || !isUniquePhrase ? inContext : candidates

  const [best] = accepted.sort(
    (a, b) =>
      similarity(anchor, b) - similarity(anchor, a) ||
      Math.abs(a.position - anchor.position) - Math.abs(b.position - anchor.position),
  )
  if (!best) return null
  return {
    start: offsets[best.position]!,
    end: offsets[best.position + quote.length - 1]! + 1,
  }
}

type Context = Pick<HighlightAnchor, 'before' | 'after'>

/** Junta espaços seguidos e guarda de onde veio cada caractere. */
function collapseSpaces(text: string): { value: string; offsets: number[] } {
  let value = ''
  const offsets: number[] = []
  for (let index = 0; index < text.length; index++) {
    const isSpace = /\s/.test(text[index]!)
    if (isSpace && value.endsWith(' ')) continue
    value += isSpace ? ' ' : text[index]
    offsets.push(index)
  }
  return { value, offsets }
}

function contextOf(text: string, start: number, end: number): Context {
  return {
    // Um emoji cortado ao meio viraria um caractere inválido no arquivo.
    before: text.slice(Math.max(0, start - CONTEXT_LENGTH), start).replace(/^[\uDC00-\uDFFF]/, ''),
    after: text.slice(end, end + CONTEXT_LENGTH).replace(/[\uD800-\uDBFF]$/, ''),
  }
}

function positionsOf(text: string, quote: string): number[] {
  const positions: number[] = []
  for (let at = text.indexOf(quote); at !== -1; at = text.indexOf(quote, at + 1)) positions.push(at)
  return positions
}

function wordsOf(text: string): string[] {
  return [...wordSegmenter.segment(text)].filter((part) => part.isWordLike).map((part) => part.segment)
}

/** A palavra vizinha, de um dos lados, continua a mesma. Sem vizinhas na âncora, não há o que comparar. */
function sharesNeighbor(anchor: Context, candidate: Context): boolean {
  const previous = wordsOf(anchor.before).at(-1)
  const next = wordsOf(anchor.after)[0]
  if (previous === undefined && next === undefined) return true
  return (
    (previous !== undefined && previous === wordsOf(candidate.before).at(-1)) ||
    (next !== undefined && next === wordsOf(candidate.after)[0])
  )
}

/** Evita achar "the" dentro de "there" quando o grifo era da palavra inteira. */
function cutsNewWord(quote: string, anchor: Context, candidate: Context): boolean {
  const cutsStart = (context: Context) => joinsWord(context.before.at(-1), quote.at(0))
  const cutsEnd = (context: Context) => joinsWord(quote.at(-1), context.after.at(0))
  return (cutsStart(candidate) && !cutsStart(anchor)) || (cutsEnd(candidate) && !cutsEnd(anchor))
}

function joinsWord(left = '', right = ''): boolean {
  return SPACED_LETTER.test(left) && SPACED_LETTER.test(right)
}

/** Quantos caracteres em volta, a partir do trecho, continuam iguais. */
function similarity(anchor: Context, candidate: Context): number {
  let before = 0
  while (before < anchor.before.length && anchor.before.at(-1 - before) === candidate.before.at(-1 - before)) before++
  let after = 0
  while (after < anchor.after.length && anchor.after[after] === candidate.after[after]) after++
  return before + after
}
