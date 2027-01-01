import type { ItemKind, VaultIndexPort } from '../../src/application/ports'
import { progressOf } from '../../src/domain/stories/progress'

const KINDS: ItemKind[] = ['story', 'translation', 'note', 'deck', 'card', 'listening']

/** O que o app entende de um vault: itens, vencimentos e progresso. É o conteúdo de `expected.json`. */
export async function describeVault(index: VaultIndexPort) {
  const synced = await index.sync()
  if (synced.status !== 'ready') throw new Error(`O vault não abre: ${JSON.stringify(synced.problem)}`)
  return {
    vault: synced.vault.value,
    problems: index.problems(),
    items: KINDS.flatMap((kind) =>
      index.items(kind).map(({ path, parentPath, value }) => ({ kind, path, parentPath, value })),
    ),
    cards: index.cards(),
    stories: index.items('story').map(({ value: { id, parts } }) => ({
      id,
      progress: progressOf(parts, index.storyEvents(id)),
    })),
  }
}
