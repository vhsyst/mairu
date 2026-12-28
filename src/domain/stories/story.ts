export interface StoryPart {
  /** `null` quando o texto ainda não tem marcador. O id é criado ao salvar. */
  id: string | null
  audio: string | null
  text: string
}

export interface Story {
  id: string
  title: string
  audio: string | null
  /** ISO 8601 com fuso, como está no arquivo. */
  created: string
  /** Na ordem de leitura. Sempre há pelo menos uma (RN-01). */
  parts: StoryPart[]
}
