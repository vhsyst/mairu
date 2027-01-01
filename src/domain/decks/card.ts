export interface Card {
  id: string
  audio: string | null
  /** O trecho, como está no arquivo, mesmo que não valha. Leia com `readClip`. */
  clip: string | null
  /** ISO 8601 com fuso, como está no arquivo. */
  created: string
  front: string
  back: string
}

/** Um card precisa de frente ou de áudio: só com o áudio, ele serve para treinar a escuta. */
export function isBlankCard({ front, hasAudio }: { front: string; hasAudio: boolean }): boolean {
  return front.trim() === '' && !hasAudio
}
