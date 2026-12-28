/** Sessão de MAR. Tem título, link ou os dois (RN-37). */
export interface ListeningSession {
  id: string
  /** Data local, como `2026-12-28`. */
  date: string
  title: string | null
  link: string | null
  minutes: number
  /** De 1 a 5. */
  comprehension: number
  /** O que ficou na cabeça. */
  notes: string
}
