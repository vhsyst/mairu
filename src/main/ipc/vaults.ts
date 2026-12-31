import { mkdir } from 'node:fs/promises'
import { BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent, type OpenDialogOptions, shell } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { texts } from '../language'
import type { OpenVault } from '../open-vault'

/** `started` termina quando os recentes já foram lidos. */
export function registerVaultsIpc(vaults: OpenVault, started: Promise<void>): void {
  // A tela não escolhe caminhos: só usa os que saíram da janela de pastas ou da lista de recentes.
  let newVaultFolder: string | null = null

  ipcMain.handle(IPC_CHANNELS.getVaultsState, async () => {
    await started
    return vaults.state
  })
  ipcMain.handle(IPC_CHANNELS.chooseNewVaultFolder, async (event) => {
    const folder = await chooseFolder(event, {
      title: texts().vaults.newFolderDialogTitle,
      buttonLabel: texts().vaults.newFolderDialogButton,
      properties: ['openDirectory', 'createDirectory', 'promptToCreate'],
    })
    if (folder !== null) newVaultFolder = folder
    return folder
  })
  ipcMain.handle(IPC_CHANNELS.createVault, (_event, name: unknown) => {
    if (typeof name !== 'string') throw new Error('Nome inválido')
    if (newVaultFolder === null) throw new Error('Nenhuma pasta escolhida')
    return vaults.create(newVaultFolder, name)
  })
  ipcMain.handle(IPC_CHANNELS.openVaultFolder, async (event) => {
    const folder = await chooseFolder(event, { title: texts().vaults.openDialogTitle, properties: ['openDirectory'] })
    if (folder !== null) await vaults.open(folder)
  })
  ipcMain.handle(IPC_CHANNELS.openVault, (_event, path: unknown) => vaults.open(knownPath(vaults, path)))
  ipcMain.handle(IPC_CHANNELS.removeRecentVault, (_event, path: unknown) =>
    vaults.removeRecent(knownPath(vaults, path)),
  )
  ipcMain.handle(IPC_CHANNELS.dismissVaultProblem, () => vaults.dismissProblem())
  ipcMain.handle(IPC_CHANNELS.openBackupsFolder, async (_event, which: unknown): Promise<boolean> => {
    if (which !== 'current' && which !== 'all') throw new Error('Pasta desconhecida')
    try {
      const folder = await vaults.backupsFolder(which)
      await mkdir(folder, { recursive: true })
      const failure = await shell.openPath(folder)
      if (failure) console.error('Falha ao abrir a pasta das cópias:', failure)
      return failure === ''
    } catch (error) {
      console.error('Falha ao abrir a pasta das cópias:', error)
      return false
    }
  })
}

function knownPath(vaults: OpenVault, path: unknown): string {
  const { recent, problem } = vaults.state
  const known = [...recent, ...(problem ? [problem] : [])].find((vault) => vault.path === path)
  if (!known) throw new Error('Vault desconhecido')
  return known.path
}

async function chooseFolder(event: IpcMainInvokeEvent, options: OpenDialogOptions): Promise<string | null> {
  const window = BrowserWindow.fromWebContents(event.sender)
  const result = await (window ? dialog.showOpenDialog(window, options) : dialog.showOpenDialog(options))
  return result.canceled ? null : (result.filePaths[0] ?? null)
}
