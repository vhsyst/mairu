import type { ItemKind, NewItem } from '../../application/ports'
import { createSlug } from '../../domain/vaults/slug'

export const VAULT_FILE = 'mairu.json'

/** Pastas com itens. As outras são ignoradas. */
export const ITEM_FOLDERS = ['stories', 'decks', 'listening']

export const HISTORY_FOLDER = 'history'

const HISTORY_PATH = /^history\/\d{4}-\d{2}\/[^/\\:\0]+\.jsonl$/

export const isHistoryPath = (path: string) => HISTORY_PATH.test(path)

const PATTERNS: [ItemKind, RegExp][] = [
  ['card', /^decks\/[^/]+\/cards\/[^/]+\.md$/],
  ['note', /^stories\/[^/]+\/notes\/[^/]+\.md$/],
  ['translation', /^stories\/[^/]+\/translation\.md$/],
  ['story', /^stories\/[^/]+\/story\.md$/],
  ['deck', /^decks\/[^/]+\/deck\.md$/],
  ['listening', /^listening\/[^/]+\/[^/]+\.md$/],
]

/** Tipo do item pelo caminho, ou `null` se o arquivo não for do app ou o caminho não for seguro. */
export function kindOfPath(path: string): ItemKind | null {
  if (/[\\:\0]/.test(path) || path.split('/').some((segment) => segment.startsWith('.'))) return null
  return PATTERNS.find(([, pattern]) => pattern.test(path))?.[0] ?? null
}

export function parentPathOf(path: string): string | null {
  const [root, folder, group] = path.split('/')
  if (kindOfPath(path) === 'translation') return `${root}/${folder}/story.md`
  if (group === 'cards') return `${root}/${folder}/deck.md`
  if (group === 'notes') return `${root}/${folder}/story.md`
  return null
}

export function pathForNew(item: NewItem): string {
  const { kind, value } = item
  switch (kind) {
    case 'story':
      return `stories/${folderName(value.title, value.id)}/story.md`
    case 'deck':
      return `decks/${folderName(value.name, value.id)}/deck.md`
    case 'listening':
      return `listening/${value.date.slice(0, 4)}/${value.date}-${value.id}.md`
    case 'translation':
      return item.parentPath.replace(/story\.md$/, 'translation.md')
    case 'note':
      return `${item.parentPath.replace(/story\.md$/, 'notes')}/${value.id}.md`
    case 'card':
      return `${item.parentPath.replace(/deck\.md$/, 'cards')}/${value.id}.md`
  }
}

/** Um título sem letras de `a-z`, como em japonês, deixa só o id. */
function folderName(title: string, id: string): string {
  const slug = createSlug(title)
  return slug === '' ? id : `${slug}-${id}`
}
