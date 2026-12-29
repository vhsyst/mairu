import { changeFontSize, type FontSizeChange } from '../../domain/stories/font-size'
import type { ReadingSettingsPort } from '../ports'

export interface FontSizeState {
  /** Em px. */
  size: number
  canIncrease: boolean
  canDecrease: boolean
}

/** O tamanho do texto das histórias nesta máquina (RF-14). */
export async function showFontSize(settings: Pick<ReadingSettingsPort, 'read'>): Promise<FontSizeState> {
  return stateOf((await settings.read()).fontSize)
}

export async function saveFontSize(settings: ReadingSettingsPort, change: FontSizeChange): Promise<FontSizeState> {
  const { fontSize } = await settings.update((current) => ({
    ...current,
    fontSize: changeFontSize(current.fontSize, change),
  }))
  return stateOf(fontSize)
}

function stateOf(size: number): FontSizeState {
  return {
    size,
    canIncrease: changeFontSize(size, 'increase') !== size,
    canDecrease: changeFontSize(size, 'decrease') !== size,
  }
}
