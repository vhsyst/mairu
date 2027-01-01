import type { Clip } from '../../../shared/ipc'
import { isClipWithin } from '../../components/audio-playback'

/** O áudio escolhido no vault e o que já foi marcado nele. Os tempos são em segundos. */
export interface ClipDraft {
  path: string
  start: number | null
  end: number | null
}

/**
 * O trecho a gravar. Com só uma das marcas, a outra é o começo ou o final do áudio, e sem nenhuma vale o
 * áudio inteiro (`null`).
 */
export function clipOf({ start, end }: ClipDraft, duration: number): Clip | null {
  if (start === null && end === null) return null
  return { start: start ?? 0, end: end ?? Math.ceil(duration * 10) / 10 }
}

/** `duration` é zero até o áudio ser lido. */
export function isClipValid(clip: Clip, duration: number): boolean {
  return clip.end > clip.start && (duration === 0 || isClipWithin(clip, duration))
}

/** Um ponto do áudio, em décimos de segundo e sem passar das pontas. */
export function toMark(seconds: number, duration: number): number {
  return Math.round(Math.min(Math.max(seconds, 0), duration) * 10) / 10
}
