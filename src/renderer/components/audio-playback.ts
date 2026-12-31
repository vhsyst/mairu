import { create } from 'zustand'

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
