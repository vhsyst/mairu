export interface Card {
  id: string
  audio: string | null
  /** ISO 8601 com fuso, como está no arquivo. */
  created: string
  front: string
  back: string
}

/** Um card precisa de frente ou de áudio: só com o áudio, ele serve para treinar a escuta. */
export function isBlankCard({ front, audio }: { front: string; audio: unknown }): boolean {
  return front.trim() === '' && audio === null
}
