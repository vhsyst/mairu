import { isDeepStrictEqual } from 'node:util'
import type { VaultItem } from '../../application/ports'
import { parseFields, splitFrontmatter, updateFields } from './frontmatter'
import { ITEM_FORMATS, type ItemFormat } from './item-formats'
import { decodeText } from './text'
import { VaultFileError } from './vault-file-error'

// O TypeScript não liga `kind` a `value` em uma união; aqui eles sempre vêm do mesmo item.
const formatOf = (kind: VaultItem['kind']) => ITEM_FORMATS[kind] as ItemFormat<VaultItem['value']>

export function parseItem(kind: VaultItem['kind'], text: string): VaultItem {
  const { yaml, body } = splitFrontmatter(text)
  return { kind, value: formatOf(kind).read(parseFields(yaml), body) } as VaultItem
}

/**
 * Texto do arquivo com o item novo, aproveitando o que não mudou em `original`. Recusa um item que
 * não seria lido de volta igual, como uma frente de card que contém `<!-- back -->`.
 */
export function formatItem(
  item: VaultItem,
  original: { text: string; item: VaultItem } | null,
  newId: () => string,
): { text: string; item: VaultItem } {
  if (original && isDeepStrictEqual(original.item, item)) return original

  const format = formatOf(item.kind)
  const value = format.prepare(item.value, newId)
  const body = format.body(value)
  const source = original ? splitFrontmatter(original.text) : { yaml: '', body: '' }
  const previous = original && { fields: format.fields(original.item.value), body: format.body(original.item.value) }

  const yaml = updateFields(source.yaml, previous?.fields ?? {}, format.fields(value))
  const newBody = previous?.body === body ? source.body : body === '' ? '' : `\n${body}\n`
  const text = `---\n${yaml}---\n${newBody}`

  const prepared = { kind: item.kind, value } as VaultItem
  const readBack = parseItem(item.kind, decodeText(Buffer.from(text)))
  if (!isDeepStrictEqual(readBack, prepared)) throw new VaultFileError('ambiguous-text')
  return { text, item: prepared }
}
