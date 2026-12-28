import { ipcMain } from 'electron'
import { createHighlightAnchor } from '../../application/notes/create-highlight-anchor'
import { locateHighlight } from '../../application/notes/locate-highlight'
import { IPC_CHANNELS, type HighlightAnchor, type TextRange } from '../../shared/ipc'

// Descartável: prova técnica da T-03. Sai na etapa 3, com os grifos de verdade.
export function registerHighlightTestIpc(): void {
  ipcMain.handle(IPC_CHANNELS.isHighlightTestEnabled, () => process.env['MAIRU_TEST_HIGHLIGHT'] === '1')
  ipcMain.handle(IPC_CHANNELS.createTestHighlight, (_event, text: unknown, range: unknown) => {
    if (typeof text !== 'string' || !isTextRange(range, text.length)) throw new Error('Seleção inválida')
    return createHighlightAnchor({ text, range })
  })
  ipcMain.handle(IPC_CHANNELS.locateTestHighlight, (_event, text: unknown, anchor: unknown) => {
    if (typeof text !== 'string' || !isHighlightAnchor(anchor)) throw new Error('Grifo inválido')
    return locateHighlight({ text, anchor })
  })
}

function isPosition(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0
}

function isTextRange(value: unknown, textLength: number): value is TextRange {
  if (typeof value !== 'object' || value === null) return false
  const { start, end } = value as Record<string, unknown>
  return isPosition(start) && isPosition(end) && start <= end && end <= textLength
}

function isHighlightAnchor(value: unknown): value is HighlightAnchor {
  if (typeof value !== 'object' || value === null) return false
  const { quote, before, after, position } = value as Record<string, unknown>
  return [quote, before, after].every((part) => typeof part === 'string') && isPosition(position)
}
