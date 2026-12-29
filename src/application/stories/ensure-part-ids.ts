import type { StoryPart } from '../../domain/stories/story'
import type { StoredItemOf, VaultFilesPort, VaultIndexPort } from '../ports'
import { type Blocked, blockedBy, CHANGED_OUTSIDE } from '../vaults/outcome'

/** Em um arquivo feito à mão, uma parte pode não ter id. O que se refere a ela precisa dele já gravado. */
export async function ensurePartIds(
  deps: {
    files: Pick<VaultFilesPort, 'save'>
    index: Pick<VaultIndexPort, 'saveItem'>
    newId: () => string
  },
  story: StoredItemOf<'story'>,
): Promise<{ status: 'ready'; parts: StoryPart[] } | Blocked> {
  const { parts } = story.value
  if (parts.every(({ id }) => id !== null)) return { status: 'ready', parts }

  // Os ids vão prontos: sem nenhuma mudança, `save` não regrava o arquivo.
  const withIds = parts.map((part) => ({ ...part, id: part.id ?? deps.newId() }))
  const result = await deps.files.save(story, { kind: 'story', value: { ...story.value, parts: withIds } })
  if (result.status === 'changed-outside') return CHANGED_OUTSIDE
  if (result.status !== 'saved') return blockedBy(result.problem)
  await deps.index.saveItem(result.stored)
  return { status: 'ready', parts: withIds }
}
