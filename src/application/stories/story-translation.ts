import { type StoryTranslation, translationIdOf, updateTranslations } from '../../domain/stories/translation'
import type { ReadResult, StoredItemOf, VaultFilesPort, VaultIndexPort, VaultItem } from '../ports'
import { type Blocked, blockedBy, CHANGED_OUTSIDE } from '../vaults/outcome'
import type { PartInput } from './story-content'

export const translationPathOf = (storyPath: string) => storyPath.replace(/story\.md$/, 'translation.md')

type Current = Extract<ReadResult, { status: 'ready' }>['item'] | null

/** As traduções como estão no arquivo, se ele ainda é o que a tela leu. `revision` é `null` se não havia um. */
export async function readSeenTranslation(
  deps: { files: Pick<VaultFilesPort, 'read'>; index: Pick<VaultIndexPort, 'problems'> },
  storyPath: string,
  revision: string | null,
): Promise<{ status: 'ready'; translation: StoredItemOf<'translation'> | null } | Blocked> {
  const path = translationPathOf(storyPath)
  const problem = deps.index.problems().find((problem) => problem.path === path)
  if (problem) return blockedBy(problem)

  const result = await deps.files.read(path)
  if (result.status === 'problem' && result.problem.reason !== 'missing') return blockedBy(result.problem)
  const current: Current = result.status === 'ready' ? result.item : null
  if ((current?.revision ?? null) !== revision) return CHANGED_OUTSIDE
  return { status: 'ready', translation: current?.kind === 'translation' ? current : null }
}

/** Se alguma tradução não puder ser gravada, como a que tem um marcador de parte no meio. */
export function hasInvalidTranslation(files: Pick<VaultFilesPort, 'canStore'>, parts: readonly PartInput[]): boolean {
  const story = 'a'.repeat(12)
  return !parts.every(({ translation }) => files.canStore(translationItem(story, [{ part: story, text: translation }])))
}

/**
 * Grava as traduções de uma história que acabou de ser salva. `false` se não foi possível. `before` são as
 * partes de antes, e `after`, as de agora, já com id.
 */
export async function saveTranslation(
  deps: {
    files: Pick<VaultFilesPort, 'create' | 'save' | 'removeTranslation'>
    index: Pick<VaultIndexPort, 'saveItem' | 'removeItems'>
  },
  story: { id: string; path: string },
  current: StoredItemOf<'translation'> | null,
  before: Parameters<typeof updateTranslations>[1],
  after: Parameters<typeof updateTranslations>[2],
): Promise<boolean> {
  const parts = updateTranslations(current?.value.parts ?? [], before, after)
  if (!parts) return true
  try {
    if (current && parts.length === 0) {
      const result = await deps.files.removeTranslation(current)
      if (result.status !== 'removed') return false
      await deps.index.removeItems([current.path])
      return true
    }
    const result = current
      ? await deps.files.save(current, { kind: 'translation', value: { ...current.value, parts } })
      : await deps.files.create({ ...translationItem(story.id, parts), parentPath: story.path })
    if (result.status !== 'saved') return false
    await deps.index.saveItem(result.stored)
    return true
  } catch (error) {
    console.error('Falha ao gravar a tradução:', error)
    return false
  }
}

const translationItem = (
  story: string,
  parts: StoryTranslation['parts'],
): Extract<VaultItem, { kind: 'translation' }> => ({
  kind: 'translation',
  value: { id: translationIdOf(story), story, parts },
})
