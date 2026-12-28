export interface ReviewSettings {
  newPerDay: number
  /** Retenção-alvo do FSRS, entre 0 e 1. */
  retention: number
  /** Hora em que o dia de estudo vira, como `04:00` (RN-22). */
  dayStart: string
  fsrs: 'FSRS-7'
  /** `null` usa os pesos padrão da biblioteca. */
  weights: number[] | null
}

export interface Vault {
  id: string
  name: string
  review: ReviewSettings
}

/** Quantidade de pesos do FSRS-7. Com outra, o `ts-fsrs` lança um erro. */
export const FSRS_WEIGHT_COUNT = 34
