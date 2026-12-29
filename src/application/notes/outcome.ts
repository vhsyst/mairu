import type { SaveOutcomeOf } from '../vaults/outcome'

export type SaveNoteOutcome = SaveOutcomeOf<'empty-selection' | 'empty-note' | 'overlap' | 'marker-in-text'>
