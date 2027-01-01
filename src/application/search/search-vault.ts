import { plainText } from '../../domain/search/plain-text'
import {
  countWords,
  type Excerpt,
  excerptOf,
  hasEveryWord,
  parseSearch,
  type SearchQuery,
} from '../../domain/search/search-query'
import type { StoredItem, StoredItemOf, VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'

/** Mais que isto ninguém percorre: é melhor digitar outra palavra. */
const LIMIT = 20

export type SearchResult =
  /** `part` é a posição da parte com o texto, ou `null` se ele está no título. */
  | { type: 'story'; id: string; title: Excerpt; text: Excerpt | null; part: number | null }
  /** `id` é o da história, e `part`, a posição da parte traduzida. */
  | { type: 'translation'; id: string; title: Excerpt; text: Excerpt; part: number }
  | { type: 'card'; id: string; title: Excerpt; text: Excerpt | null; deckId: string; deckName: string }
  | { type: 'deck'; id: string; title: Excerpt; text: Excerpt | null }
  | { type: 'note'; id: string; title: Excerpt; text: null; storyId: string; storyTitle: string; sticky: boolean }

export interface SearchGroup {
  /** `open` traz as partes, as traduções e as notas da história aberta. */
  type: 'open' | SearchResult['type']
  /** Quantos existem, também os que passaram do limite. */
  total: number
  results: SearchResult[]
}

type Index = Pick<VaultIndexPort, 'item' | 'notesOf' | 'search' | 'translationOf'>

/** Procura no vault inteiro. A história aberta vem primeiro, e só os grupos com resultado aparecem. */
export function searchVault(index: Index, input: string, openStoryId: string | null): SearchGroup[] {
  const query = parseSearch(input)
  if (query.length === 0) return []
  const open = openStoryId === null ? null : findItem(index, 'story', openStoryId)
  const found = index.search(query, { limit: LIMIT, except: open?.path ?? null })
  const parents = new Map<string, { id: string; name: string } | null>()
  const translationOf = (item: StoredItemOf<'translation'>, storyId: string | null) => {
    const story = storyId === null ? null : findItem(index, 'story', storyId)
    return story && bestTranslation(story, item, query)
  }
  /** O deck de um card ou a história de uma nota. `null` se o arquivo dele tem um problema. */
  const parentOf = (id: string) => {
    if (!parents.has(id)) {
      const parent = index.item(id)
      const name = parent?.kind === 'deck' ? parent.value.name : parent?.kind === 'story' ? parent.value.title : null
      parents.set(id, name === null ? null : { id, name })
    }
    return parents.get(id) ?? null
  }

  const groups: SearchGroup[] = open ? [searchStory(index, open, query)] : []
  for (const type of ['story', 'translation', 'card', 'deck', 'note'] as const) {
    const { total, matches } = found[type]
    const results = matches.flatMap(({ item, parentId }) => {
      const result =
        item.kind === 'translation'
          ? translationOf(item, parentId)
          : toResult(item, parentId === null ? null : parentOf(parentId), query)
      return result ? [result] : []
    })
    groups.push({ type, total, results })
  }
  return groups.filter(({ results }) => results.length > 0)
}

/** Na história aberta, cada parte com a busca é um resultado. */
function searchStory(index: Index, story: StoredItemOf<'story'>, query: SearchQuery): SearchGroup {
  const { id, title, parts } = story.value
  const results: SearchResult[] = []
  if (hasEveryWord(title, query)) results.push({ type: 'story', id, title: excerptOf(title, query), text: null, part: null })
  const texts = parts.map(({ text }) => plainText(text))
  for (const [part, text] of texts.entries())
    if (hasEveryWord(text, query)) results.push(partResult(story, part, text, query))
  // As palavras podem estar em partes diferentes.
  if (results.length === 0 && hasEveryWord([title, ...texts].join('\n'), query)) {
    const result = toResult(story, null, query)
    if (result) results.push(result)
  }
  const translation = index.translationOf(story.path)
  if (translation)
    for (const { part, text } of translationsOf(story, translation))
      if (hasEveryWord(text, query)) results.push(translationResult(story, part, text, query))
  for (const note of index.notesOf(story.path)) {
    if (!hasEveryWord(plainText(note.value.text), query)) continue
    const result = toResult(note, { id, name: title }, query)
    if (result) results.push(result)
  }
  return { type: 'open', total: results.length, results: results.slice(0, LIMIT) }
}

function partResult(story: StoredItemOf<'story'>, part: number, text: string, query: SearchQuery): SearchResult {
  const { id, title } = story.value
  return { type: 'story', id, title: excerptOf(title, query), text: excerptOf(text, query), part }
}

/** As traduções das partes que existem, na ordem da leitura. */
function translationsOf(story: StoredItemOf<'story'>, translation: StoredItemOf<'translation'>) {
  const byPart = new Map(translation.value.parts.map(({ part, text }) => [part, text]))
  return story.value.parts.flatMap(({ id }, part) => {
    const text = id === null ? undefined : byPart.get(id)
    return text ? [{ part, text: plainText(text) }] : []
  })
}

/** A parte com mais palavras da busca. `null` se só uma tradução sem parte as tem. */
function bestTranslation(
  story: StoredItemOf<'story'>,
  translation: StoredItemOf<'translation'>,
  query: SearchQuery,
): SearchResult | null {
  const found = translationsOf(story, translation)
  const counts = found.map(({ text }) => countWords(text, query))
  const best = Math.max(0, ...counts)
  const place = found[counts.indexOf(best)]
  return best > 0 && place ? translationResult(story, place.part, place.text, query) : null
}

function translationResult(story: StoredItemOf<'story'>, part: number, text: string, query: SearchQuery): SearchResult {
  const { id, title } = story.value
  return { type: 'translation', id, title: excerptOf(title, query), text: excerptOf(text, query), part }
}

function toResult(
  item: Exclude<StoredItem, { kind: 'translation' }>,
  parent: { id: string; name: string } | null,
  query: SearchQuery,
): SearchResult | null {
  switch (item.kind) {
    case 'story': {
      const { id, title, parts } = item.value
      if (hasEveryWord(title, query)) return { type: 'story', id, title: excerptOf(title, query), text: null, part: null }
      const texts = parts.map(({ text }) => plainText(text))
      const counts = texts.map((text) => countWords(text, query))
      const part = counts.indexOf(Math.max(...counts))
      return partResult(item, part, texts[part]!, query)
    }
    case 'card': {
      if (!parent) return null
      const { id, front, back } = item.value
      const [title, text] = [excerptOf(plainText(front), query), excerptOf(plainText(back), query)]
      return { type: 'card', id, title, text: text.text ? text : null, deckId: parent.id, deckName: parent.name }
    }
    case 'deck': {
      const { id, name, description } = item.value
      const text = plainText(description)
      // A descrição só ajuda se a busca está nela.
      const shown = countWords(text, query) > 0 ? excerptOf(text, query) : null
      return { type: 'deck', id, title: excerptOf(name, query), text: shown }
    }
    case 'note': {
      if (!parent) return null
      const { id, text, type } = item.value
      const title = excerptOf(plainText(text), query)
      return { type: 'note', id, title, text: null, storyId: parent.id, storyTitle: parent.name, sticky: type === 'sticky' }
    }
    case 'listening':
      return null
  }
}
