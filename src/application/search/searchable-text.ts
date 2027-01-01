import { plainText } from '../../domain/search/plain-text'
import type { VaultItem } from '../ports'

/** O que a busca lê de um item. O que está em `name` vale mais na ordem dos resultados. */
export interface SearchableText {
  name: string
  body: string
}

/** Sem as marcas do Markdown. `null` se não há o que procurar, como em um grifo sem nota. */
export function searchableTextOf(item: VaultItem): SearchableText | null {
  const text = textOf(item)
  return text && (text.name.trim() || text.body.trim()) ? text : null
}

function textOf({ kind, value }: VaultItem): SearchableText | null {
  switch (kind) {
    case 'story':
      return { name: value.title, body: value.parts.map(({ text }) => plainText(text)).join('\n') }
    case 'translation':
      return { name: '', body: value.parts.map(({ text }) => plainText(text)).join('\n') }
    case 'card':
      return { name: plainText(value.front), body: plainText(value.back) }
    case 'deck':
      return { name: value.name, body: plainText(value.description) }
    case 'note':
      return { name: '', body: plainText(value.text) }
    case 'listening':
      return null
  }
}
