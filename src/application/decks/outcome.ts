import type { SaveOutcomeOf } from '../vaults/outcome'

export type SaveOutcome = SaveOutcomeOf<
  'empty-name' | 'empty-card' | 'marker-in-text' | 'audio-missing' | 'audio-unsupported' | 'invalid-clip'
>
