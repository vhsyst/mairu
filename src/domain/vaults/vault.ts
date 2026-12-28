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

/** Configuração de um vault novo (RN-20, RN-21, RN-22). */
export const DEFAULT_REVIEW_SETTINGS: Readonly<ReviewSettings> = {
  newPerDay: 10,
  retention: 0.9,
  dayStart: '04:00',
  fsrs: 'FSRS-7',
  weights: null,
}
