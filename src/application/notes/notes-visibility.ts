import type { ReadingSettingsPort } from '../ports'

/** Se a coluna de notas aparece ao lado das histórias, nesta máquina (RF-20). */
export async function showNotesVisibility(settings: Pick<ReadingSettingsPort, 'read'>): Promise<boolean> {
  return (await settings.read()).notesVisible
}

export async function saveNotesVisibility(settings: ReadingSettingsPort, notesVisible: boolean): Promise<void> {
  await settings.update((current) => ({ ...current, notesVisible }))
}
