import type { Worker } from 'node:worker_threads'
import type { BackupMessage } from '../infrastructure/backups/backup-worker'
import createBackupWorker from '../infrastructure/backups/backup-worker?nodeWorker'
import type { RunBackupTask } from '../infrastructure/backups/vault-backups'

/** Copia e apaga em um worker, porque um vault grande leva segundos e travaria a janela. */
export const runBackupInWorker: RunBackupTask = (task, onProgress) =>
  new Promise((resolve, reject) => {
    const worker: Worker = createBackupWorker({ workerData: task })
    worker.on('message', (message: BackupMessage) => {
      if (message.type === 'progress') onProgress(message.progress)
      else resolve()
    })
    worker.on('error', reject)
    // Depois de `done`, a promessa já terminou e isto não tem efeito.
    worker.on('exit', (code) => reject(new Error(`The backup worker stopped with code ${code}`)))
  })
