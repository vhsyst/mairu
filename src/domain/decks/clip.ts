/** O pedaço de um áudio que um card toca, em segundos. */
export interface Clip {
  start: number
  end: number
}

const CLIP = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)[ \t]+(\S.*)$/

const isOrdered = ({ start, end }: Clip) => start >= 0 && end > start && Number.isFinite(end)

/**
 * O trecho gravado em um card, como `12.4-15.9 audio/part-1.mp3`. `null` se ele não vale para `audio`, e
 * então o card toca o áudio inteiro (RN-70). Só quem conhece a duração sabe se ele passa do fim.
 */
export function readClip(text: string | null, audio: string | null): Clip | null {
  const [, start, end, path] = CLIP.exec(text?.trim() ?? '') ?? []
  if (path === undefined || path !== audio) return null
  const clip = { start: Number(start), end: Number(end) }
  return isOrdered(clip) ? clip : null
}

/** O texto a gravar, com um décimo de segundo de precisão. `null` se o trecho não é válido. */
export function formatClip(clip: Clip, audio: string): string | null {
  const [start, end] = [toTenths(clip.start), toTenths(clip.end)]
  return isOrdered({ start, end }) ? `${start}-${end} ${audio}` : null
}

const toTenths = (seconds: number) => Math.round(seconds * 10) / 10
