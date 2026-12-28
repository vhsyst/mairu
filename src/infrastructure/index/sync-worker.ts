import { parentPort, workerData } from 'node:worker_threads'
import type { SyncProgress } from '../../application/ports'
import { syncIndex, type SyncOutcome, type SyncRequest } from './sync-index'

// Roda fora do processo principal: refazer um índice grande leva vários segundos e travaria a janela.

export type SyncMessage = { type: 'progress'; progress: SyncProgress } | { type: 'done'; outcome: SyncOutcome }

const send = (message: SyncMessage) => parentPort?.postMessage(message)

// Uma falha aqui chega ao processo principal pelo evento `error` do worker.
void syncIndex(workerData as SyncRequest, (progress) => send({ type: 'progress', progress })).then((outcome) =>
  send({ type: 'done', outcome }),
)
