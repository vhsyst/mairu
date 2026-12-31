import { parentPort, workerData } from 'node:worker_threads'
import type { BackupProgress } from '../../application/ports'
import { type BackupTask, runBackupTask } from './copy-vault'

export type BackupMessage = { type: 'progress'; progress: BackupProgress } | { type: 'done' }

const send = (message: BackupMessage) => parentPort?.postMessage(message)

// Uma falha aqui chega ao processo principal pelo evento `error` do worker.
runBackupTask(workerData as BackupTask, (progress) => send({ type: 'progress', progress }))
send({ type: 'done' })
