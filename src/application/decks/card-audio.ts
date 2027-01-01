import { type Clip, formatClip, readClip } from '../../domain/decks/clip'
import type { Card } from '../../domain/decks/card'
import { type AudioChange, prepareAudio } from '../audio/item-audio'
import type { AudioFilesPort, VaultIndexPort } from '../ports'
import { listClipSources } from './list-clip-sources'
import type { SaveOutcome } from './outcome'

/**
 * O que fazer com o áudio de um card. `use` aponta para um áudio que já está no vault, sem copiá-lo, e
 * `clip` é o trecho, ou `null` para o áudio inteiro. Trocar ou remover o áudio tira o trecho.
 */
export type CardAudioChange = AudioChange | { type: 'use'; path: string; clip: Clip | null }

type PreparedCardAudio =
  | { status: 'ready'; path: string | null; clip: string | null; isNew: boolean }
  | Extract<SaveOutcome, { status: 'refused' }>

/** `card` é o que está gravado, ou `null` ao criar. */
export async function prepareCardAudio(
  deps: { audio: Pick<AudioFilesPort, 'add'>; index: Pick<VaultIndexPort, 'item' | 'items'> },
  change: CardAudioChange,
  deckPath: string | null,
  card: Pick<Card, 'audio' | 'clip'> | null,
): Promise<PreparedCardAudio> {
  const current = card?.audio ?? null
  if (change.type !== 'use') {
    const prepared = await prepareAudio(deps.audio, change, current)
    if (prepared.status === 'refused') return prepared
    return { ...prepared, clip: change.type === 'keep' ? (card?.clip ?? null) : null }
  }

  // A história pode ter mudado por fora, e a tela não escolhe caminhos livres.
  const { path } = change
  const offered = path === current || listClipSources(deps.index, deckPath).some((source) => source.path === path)
  if (!offered) return { status: 'refused', reason: 'audio-missing' }
  const clip = change.clip && formatClip(change.clip, path)
  if (change.clip && clip === null) return { status: 'refused', reason: 'invalid-clip' }
  return { status: 'ready', path, clip, isNew: false }
}

export interface CardContent {
  front: string
  back: string
  audio: string | null
  /** O trecho que o card toca. `null` toca o áudio inteiro. */
  clip: Clip | null
  /** O arquivo tem um trecho que não vale para o áudio (RN-70). */
  clipIgnored: boolean
}

/** O que as telas mostram de um card. */
export function cardContentOf({ front, back, audio, clip: text }: Card): CardContent {
  const clip = readClip(text, audio)
  return { front, back, audio, clip, clipIgnored: text !== null && audio !== null && clip === null }
}
