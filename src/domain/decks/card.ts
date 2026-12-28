export interface Card {
  id: string
  audio: string | null
  /** ISO 8601 com fuso, como está no arquivo. */
  created: string
  front: string
  back: string
}
