import type { ItemKind, StoredItemOf, VaultIndexPort } from '../ports'

/** `null` se o item não existe mais ou é de outro tipo. */
export function findItem<K extends ItemKind>(
  index: Pick<VaultIndexPort, 'item'>,
  kind: K,
  id: string,
): StoredItemOf<K> | null {
  const item = index.item(id)
  return item?.kind === kind ? (item as StoredItemOf<K>) : null
}
