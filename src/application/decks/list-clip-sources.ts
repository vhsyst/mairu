import type { VaultIndexPort } from '../ports'
import { findItem } from '../vaults/find-item'

/** Um áudio de uma história ligada ao deck, de onde um card pode tirar um trecho. */
export interface ClipSource {
  path: string
  storyTitle: string
  /** A posição da parte, ou `null` se o áudio é o da história inteira. */
  part: number | null
}

/** Os áudios das histórias ligadas ao deck, na ordem delas. O mesmo arquivo só aparece uma vez. */
export function listClipSources(
  index: Pick<VaultIndexPort, 'item' | 'items'>,
  deckPath: string | null,
): ClipSource[] {
  const deck = index.items('deck').find(({ path }) => path === deckPath)
  const sources = new Map<string, ClipSource>()
  for (const storyId of deck?.value.stories ?? []) {
    const story = findItem(index, 'story', storyId)
    if (!story) continue
    const { title: storyTitle, audio, parts } = story.value
    const audios = [{ path: audio, part: null }, ...parts.map((part, position) => ({ path: part.audio, part: position }))]
    for (const { path, part } of audios) {
      if (path !== null && !sources.has(path)) sources.set(path, { path, storyTitle, part })
    }
  }
  return [...sources.values()]
}

/** O deck é o de um card que existe ou o que vai receber um card novo. */
export function showClipSources(
  index: Pick<VaultIndexPort, 'item' | 'items'>,
  owner: { type: 'card' | 'deck'; id: string },
): ClipSource[] {
  const deckPath =
    owner.type === 'card' ? findItem(index, 'card', owner.id)?.parentPath : findItem(index, 'deck', owner.id)?.path
  return listClipSources(index, deckPath ?? null)
}
