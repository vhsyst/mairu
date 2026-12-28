export interface Deck {
  id: string
  name: string
  /** Ids das histórias ligadas (RN-11). Podem não existir mais. */
  stories: string[]
  /** ISO 8601 com fuso, como está no arquivo. */
  created: string
  description: string
}
