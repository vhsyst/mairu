import { lstat } from 'node:fs/promises'
import { join } from 'node:path'
import { ipcMain, shell } from 'electron'
import { listProblems } from '../../application/vaults/list-problems'
import { type FileProblem, IPC_CHANNELS } from '../../shared/ipc'
import type { OpenVault } from '../open-vault'
import { text } from './input'

export function registerProblemsIpc(vaults: OpenVault): void {
  ipcMain.handle(IPC_CHANNELS.listProblems, (): FileProblem[] =>
    vaults.parts ? listProblems(vaults.parts.index) : [],
  )
  ipcMain.handle(IPC_CHANNELS.openProblemLocation, async (_event, path: unknown): Promise<boolean> => {
    const asked = text(path)
    const { parts } = vaults
    // A tela não escolhe caminhos: só os que estão na lista agora.
    const listed = parts?.index.problems().find((problem) => problem.path === asked)
    if (!parts || !listed) return false
    const file = join(parts.root, listed.path)
    try {
      // `showItemInFolder` não avisa quando o arquivo não existe.
      await lstat(file)
      shell.showItemInFolder(file)
      return true
    } catch (error) {
      console.error('Falha ao abrir o local do arquivo:', error)
      return false
    }
  })
  ipcMain.handle(IPC_CHANNELS.rebuildIndex, () => vaults.rebuildIndex())
}
