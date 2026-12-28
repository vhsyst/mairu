import { basename, dirname, resolve } from 'node:path'
import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'

// Descartável: prova técnica da T-02. Sai na T-13, com o player de verdade.
const testAudio = process.env['MAIRU_TEST_AUDIO']

export function getTestAudioRoot(): string | null {
  return testAudio ? dirname(resolve(testAudio)) : null
}

export function registerAudioTestIpc(): void {
  ipcMain.handle(IPC_CHANNELS.getTestAudioUrl, () =>
    testAudio ? `media://vault/${encodeURIComponent(basename(testAudio))}` : null,
  )
}
