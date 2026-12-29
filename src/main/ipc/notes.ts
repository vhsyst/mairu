import { ipcMain } from 'electron'
import { createHighlight } from '../../application/notes/create-highlight'
import { createSticky } from '../../application/notes/create-sticky'
import { deleteNote } from '../../application/notes/delete-note'
import { editNote } from '../../application/notes/edit-note'
import { listHighlights } from '../../application/notes/list-highlights'
import { listStickies } from '../../application/notes/list-stickies'
import { createId } from '../../infrastructure/vault/create-id'
import {
  type DeleteOutcome,
  type HighlightDetails,
  type HighlightInput,
  IPC_CHANNELS,
  type RenderedPart,
  type SaveNoteOutcome,
  type StickyDetails,
  type TextRange,
} from '../../shared/ipc'
import type { OpenVault } from '../open-vault'
import { number, text } from './input'
import { runItemAction } from './run-item-action'

export function registerNotesIpc(vaults: OpenVault): void {
  const creation = { now: () => new Date(), newId: createId }

  ipcMain.handle(IPC_CHANNELS.listHighlights, (_event, storyId: unknown, texts: unknown): HighlightDetails[] => {
    const input = { storyId: text(storyId), texts: renderedParts(texts) }
    const { parts } = vaults
    return parts ? listHighlights(parts.index, input) : []
  })
  ipcMain.handle(IPC_CHANNELS.createHighlight, (_event, input: unknown) => {
    const highlight = highlightInput(input)
    return runItemAction<SaveNoteOutcome>(vaults, (deps) => createHighlight({ ...deps, ...creation }, highlight))
  })
  ipcMain.handle(IPC_CHANNELS.listStickies, (_event, storyId: unknown): StickyDetails[] => {
    const id = text(storyId)
    const { parts } = vaults
    return parts ? listStickies(parts.index, id) : []
  })
  ipcMain.handle(IPC_CHANNELS.createSticky, (_event, storyId: unknown, content: unknown) => {
    const sticky = { storyId: text(storyId), text: text(content) }
    return runItemAction<SaveNoteOutcome>(vaults, (deps) => createSticky({ ...deps, ...creation }, sticky))
  })
  ipcMain.handle(IPC_CHANNELS.editNote, (_event, id: unknown, revision: unknown, content: unknown) => {
    const note = { id: text(id), revision: text(revision), text: text(content) }
    return runItemAction<SaveNoteOutcome>(vaults, (deps) => editNote(deps, note))
  })
  ipcMain.handle(IPC_CHANNELS.deleteNote, (_event, id: unknown, revision: unknown) => {
    const note = { id: text(id), revision: text(revision) }
    return runItemAction<DeleteOutcome>(vaults, (deps) => deleteNote(deps, note))
  })
}

function renderedParts(value: unknown): RenderedPart[] {
  if (!Array.isArray(value)) throw new Error('Textos inválidos')
  return value.map((part: RenderedPart) => ({ partId: text(part.partId), text: text(part.text) }))
}

function highlightInput(value: unknown): HighlightInput {
  const input = value as HighlightInput
  const content = text(input.text)
  return {
    storyId: text(input.storyId),
    revision: text(input.revision),
    position: number(input.position),
    text: content,
    range: textRange(input.range, content.length),
    note: text(input.note),
  }
}

function textRange(value: unknown, textLength: number): TextRange {
  const { start, end } = value as TextRange
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || end > textLength)
    throw new Error('Seleção inválida')
  return { start, end }
}
