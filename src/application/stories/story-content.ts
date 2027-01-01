import type { Story, StoryPart } from '../../domain/stories/story'
import { type AudioChange, prepareAudio } from '../audio/item-audio'
import type { AudioFilesPort, StoredItem, WriteResult } from '../ports'
import { type Blocked, explainFailure, type SaveOutcomeOf } from '../vaults/outcome'

export interface PartInput {
  /** `null` em uma parte nova, ou que ainda não tem marcador no arquivo. */
  id: string | null
  text: string
  audio: AudioChange
  /** Vazia se a parte não tem (RN-64). */
  translation: string
}

/** O que o usuário escreveu no editor. As partes vêm na ordem de leitura. */
export interface StoryInput {
  title: string
  audio: AudioChange
  parts: readonly PartInput[]
}

type Refusal =
  | 'empty-title'
  | 'no-parts'
  | 'empty-part'
  | 'marker-in-text'
  | 'audio-missing'
  | 'audio-unsupported'
  /** A história foi gravada, e a tradução não. */
  | 'translation-not-saved'

export type SaveStoryOutcome = SaveOutcomeOf<Refusal>

/** Uma parte gravada e a tradução a gravar. Com tradução, ela sempre tem id. */
type TranslationDraft = Pick<PartInput, 'id' | 'translation'>

type StoryContent = Pick<Story, 'title' | 'audio' | 'parts'>

/**
 * Confere o que foi escrito, copia os áudios novos (RN-35) e grava com `write`. Se algo impedir, as
 * cópias são apagadas. `current` é a história como está no arquivo, ou `null` se ela é nova.
 */
export async function writeStory(
  audio: Pick<AudioFilesPort, 'add' | 'discard'>,
  newId: () => string,
  input: StoryInput,
  current: Story | null,
  write: (content: StoryContent) => Promise<WriteResult<StoredItem>>,
): Promise<{ status: 'written'; stored: StoredItem; parts: TranslationDraft[] } | { status: 'refused'; reason: Refusal } | Blocked> {
  const title = input.title.trim()
  if (title === '') return { status: 'refused', reason: 'empty-title' }
  if (input.parts.length === 0) return { status: 'refused', reason: 'no-parts' }

  const drafts = input.parts.map((part) => {
    const known = part.id === null ? null : current?.parts.find(({ id }) => id === part.id)
    if (known === undefined) throw new Error(`Unknown part: ${part.id}`)
    return { ...part, currentAudio: known?.audio ?? null }
  })
  const isEmpty = ({ text, audio, currentAudio }: (typeof drafts)[number]) =>
    text.trim() === '' && (audio.type === 'remove' || (audio.type === 'keep' && currentAudio === null))
  if (drafts.some(isEmpty)) return { status: 'refused', reason: 'empty-part' }

  const copies: string[] = []
  const prepare = async (change: AudioChange, previous: string | null) => {
    const prepared = await prepareAudio(audio, change, previous)
    if (prepared.status === 'ready' && prepared.isNew && prepared.path) copies.push(prepared.path)
    return prepared
  }
  let written = false
  try {
    const general = await prepare(input.audio, current?.audio ?? null)
    if (general.status === 'refused') return general
    const parts: StoryPart[] = []
    for (const { id, text, audio, translation, currentAudio } of drafts) {
      const prepared = await prepare(audio, currentAudio)
      if (prepared.status === 'refused') return prepared
      // A tradução se refere à parte pelo id, que precisa estar na história.
      parts.push({ id: id ?? (translation.trim() ? newId() : null), text, audio: prepared.path })
    }
    const result = await write({ title, audio: general.path, parts })
    if (result.status !== 'saved') return explainFailure(result)
    written = true
    return {
      status: 'written',
      stored: result.stored,
      parts: parts.map(({ id }, index) => ({ id, translation: input.parts[index]!.translation })),
    }
  } finally {
    if (!written) for (const path of copies) await audio.discard(path)
  }
}

/** Todos os áudios da história: o geral e os das partes. */
export function audiosOf({ audio, parts }: Story): (string | null)[] {
  return [audio, ...parts.map((part) => part.audio)]
}
