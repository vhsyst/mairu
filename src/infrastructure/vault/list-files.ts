import type { Dirent } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { VaultProblem } from '../../application/ports'
import { isMissing } from './safe-write'
import { toFileError } from './vault-file-error'
import { HISTORY_FOLDER, isHistoryPath, ITEM_FOLDERS, kindOfPath } from './vault-paths'

const MONTH_FOLDER = /^\d{4}-\d{2}$/

/** Caminhos relativos ao vault, sempre na mesma ordem. As pastas ilegíveis vêm em `problems`. */
export interface FileList {
  paths: string[]
  problems: VaultProblem[]
}

export async function listItemFiles(root: string): Promise<FileList> {
  return listItemsIn(root, ITEM_FOLDERS)
}

/** Só os itens dentro de `folders`, com as subpastas. */
export async function listItemsIn(root: string, folders: readonly string[]): Promise<FileList> {
  const list: FileList = { paths: [], problems: [] }
  const visit = async (folder: string) => {
    for (const entry of await readFolder(root, folder, list.problems)) {
      const path = `${folder}/${entry.name}`
      if (entry.isDirectory()) await visit(path)
      else if (entry.isFile() && kindOfPath(path) !== null) list.paths.push(path)
    }
  }
  for (const folder of folders) await visit(folder)
  return list
}

export async function listHistoryFiles(root: string): Promise<FileList> {
  const list: FileList = { paths: [], problems: [] }
  for (const month of await readFolder(root, HISTORY_FOLDER, list.problems)) {
    if (!month.isDirectory() || !MONTH_FOLDER.test(month.name)) continue
    const folder = `${HISTORY_FOLDER}/${month.name}`
    for (const entry of await readFolder(root, folder, list.problems)) {
      const path = `${folder}/${entry.name}`
      if (entry.isFile() && isHistoryPath(path)) list.paths.push(path)
    }
  }
  return list
}

/** Links simbólicos não são seguidos, porque não contam como pasta nem arquivo: poderiam sair do vault. */
async function readFolder(root: string, folder: string, problems: VaultProblem[]): Promise<Dirent[]> {
  try {
    const entries = await readdir(join(root, folder), { withFileTypes: true })
    return entries.sort((a, b) => (a.name < b.name ? -1 : 1))
  } catch (error) {
    // Pasta ausente é o mesmo que vazia: o git não guarda pastas vazias.
    if (!isMissing(error)) problems.push(toFileError(error).toProblem(folder))
    return []
  }
}
