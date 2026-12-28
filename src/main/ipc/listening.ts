import { ipcMain } from 'electron'
import { createSession } from '../../application/listening/create-session'
import { deleteSession } from '../../application/listening/delete-session'
import { editSession } from '../../application/listening/edit-session'
import { listSessions } from '../../application/listening/list-sessions'
import { showSummary } from '../../application/listening/show-summary'
import { createId } from '../../infrastructure/vault/create-id'
import {
  type DeleteOutcome,
  IPC_CHANNELS,
  type ListeningSummary,
  type SaveSessionOutcome,
  type SessionDetails,
  type SessionInput,
} from '../../shared/ipc'
import type { OpenVault } from '../open-vault'
import { number, text } from './input'
import { runItemAction } from './run-item-action'

export function registerListeningIpc(vaults: OpenVault): void {
  const now = () => new Date()

  ipcMain.handle(IPC_CHANNELS.listSessions, (): SessionDetails[] => {
    const { parts } = vaults
    return parts ? listSessions(parts.index) : []
  })
  ipcMain.handle(IPC_CHANNELS.showListeningSummary, (): ListeningSummary | null => {
    const { parts } = vaults
    return parts ? showSummary({ ...parts, now }) : null
  })
  ipcMain.handle(IPC_CHANNELS.createSession, (_event, input: unknown) => {
    const session = sessionInput(input)
    return runItemAction<SaveSessionOutcome>(vaults, (deps) =>
      createSession({ ...deps, now, newId: createId }, session),
    )
  })
  ipcMain.handle(IPC_CHANNELS.editSession, (_event, id: unknown, revision: unknown, input: unknown) => {
    const session = { id: text(id), revision: text(revision), ...sessionInput(input) }
    return runItemAction<SaveSessionOutcome>(vaults, (deps) => editSession({ ...deps, now }, session))
  })
  ipcMain.handle(IPC_CHANNELS.deleteSession, (_event, id: unknown, revision: unknown) => {
    const session = { id: text(id), revision: text(revision) }
    return runItemAction<DeleteOutcome>(vaults, (deps) => deleteSession(deps, session))
  })
}

function sessionInput(input: unknown): SessionInput {
  const { date, title, link, minutes, comprehension, notes } = input as SessionInput
  return {
    date: text(date),
    title: text(title),
    link: text(link),
    minutes: number(minutes),
    comprehension: number(comprehension),
    notes: text(notes),
  }
}
