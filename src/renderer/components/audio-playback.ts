import { create } from 'zustand'
import type { Clip } from '../../shared/ipc'

export const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

/** A velocidade vale para todos os players, até o app fechar. */
export const usePlaybackRate = create<{ rate: number }>(() => ({ rate: 1 }))

type Playback = Pick<HTMLMediaElement, 'pause'>

let current: Playback | null = null

/** Os players na tela e como cada um recomeça. Ao sair dela, um player deixa de ser o último usado. */
const players = new Map<Playback, () => void>()

/** Devolve a função que o tira da lista. */
export function registerPlayer(audio: Playback, restart: () => void): () => void {
  players.set(audio, restart)
  return () => players.delete(audio)
}

/** Toca do início o último áudio usado na tela ou, se nenhum tocou ainda, `fallback` (RN-59). */
export function replayAudio(fallback: Playback | null | undefined): void {
  const restart = (current && players.get(current)) ?? (fallback && players.get(fallback))
  restart?.()
}

/** Chame quando um áudio começar: o que estava tocando para (RN-36). */
export function claimPlayback(audio: Playback): void {
  if (current !== audio) current?.pause()
  current = audio
}

export function pausePlayback(): void {
  current?.pause()
}

/** `path` é relativo ao vault e usa `/`. */
export function audioUrl(path: string): string {
  return `media://vault/${path.split('/').map(encodeURIComponent).join('/')}`
}

/** `75.8` vira `1:15`, e uma hora vira `1:00:00`. */
export function formatPlaybackTime(seconds: number): string {
  const whole = Math.floor(seconds)
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor(whole / 60) % 60
  const rest = String(whole % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

/** `75.84` vira `1:15,8`, para marcar um trecho. */
export function formatPreciseTime(seconds: number, decimalMark: string): string {
  const tenths = Math.round(seconds * 10)
  return `${formatPlaybackTime(Math.floor(tenths / 10))}${decimalMark}${tenths % 10}`
}

/** A duração informada pelo arquivo e os décimos gravados no card são arredondados. */
const DURATION_TOLERANCE = 0.1

/** Se o trecho não passa do fim do áudio (RN-70). */
export function isClipWithin(clip: Clip, duration: number): boolean {
  return clip.start < duration && clip.end <= duration + DURATION_TOLERANCE
}

/** O que o player toca: o trecho, se ele valer, ou o áudio inteiro. `duration` é zero até ser conhecida. */
export function playableRange(clip: Clip | null, duration: number): Clip {
  if (!clip || !isClipWithin(clip, duration)) return { start: 0, end: duration }
  return { start: clip.start, end: Math.min(clip.end, duration) }
}
