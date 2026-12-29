import type { SaveOutcomeOf } from '../vaults/outcome'

export type SaveNoteOutcome = SaveOutcomeOf<'empty-selection' | 'overlap' | 'marker-in-text'>
