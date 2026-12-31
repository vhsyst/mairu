import type { Stats } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { isMissing } from '../vault/safe-write'
import { AUDIO_EXTENSIONS } from './resolve-audio-path'

export type AudioSourceCheck = 'accepted' | 'folder' | 'missing' | 'unsupported'

/** Confere um arquivo de fora do vault. Só a extensão diz o tipo: o conteúdo inválido aparece no player. */
export async function checkAudioSource(path: string): Promise<AudioSourceCheck> {
  let stats: Stats
  try {
    stats = await stat(path)
  } catch (error) {
    if (isMissing(error)) return 'missing'
    throw error
  }
  // Uma pasta também pode se chamar `aula.mp3`.
  if (stats.isDirectory()) return 'folder'
  if (!stats.isFile()) return 'missing'
  return AUDIO_EXTENSIONS.includes(extname(path).toLowerCase()) ? 'accepted' : 'unsupported'
}
