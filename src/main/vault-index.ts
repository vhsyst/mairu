import type { Worker } from 'node:worker_threads'
import { indexPathOf, removeOldIndex } from '../infrastructure/index/index-path'
import type { SyncMessage } from '../infrastructure/index/sync-worker'
import createSyncWorker from '../infrastructure/index/sync-worker?nodeWorker'
import { type RunSync, VaultIndex } from '../infrastructure/index/vault-index'

/** O índice do vault em `root`, atualizado em um worker. `dataFolder` é a pasta de dados do app. */
export function createVaultIndex(dataFolder: string, root: string): VaultIndex {
  removeOldIndex(dataFolder, root)
  return new VaultIndex(root, indexPathOf(dataFolder, root), runInWorker)
}

const runInWorker: RunSync = (request, onProgress) =>
  new Promise((resolve, reject) => {
    const worker: Worker = createSyncWorker({ workerData: request })
    worker.on('message', (message: SyncMessage) => {
      if (message.type === 'progress') onProgress(message.progress)
      else resolve(message.outcome)
    })
    worker.on('error', reject)
    // Depois de `done`, a promessa já terminou e isto não tem efeito.
    worker.on('exit', (code) => reject(new Error(`The index worker stopped with code ${code}`)))
  })
