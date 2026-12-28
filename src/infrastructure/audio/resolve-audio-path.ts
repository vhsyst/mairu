import { realpath } from 'node:fs/promises'
import { extname, isAbsolute, join, relative, sep } from 'node:path'

const CONTENT_TYPES: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
}

/** As extensões aceitas, com o ponto. */
export const AUDIO_EXTENSIONS = Object.keys(CONTENT_TYPES)

export type ResolvedAudio =
  | { status: 'found'; path: string; contentType: string }
  | { status: 'forbidden' }
  | { status: 'not-found' }

/** Só aceita nomes comuns separados por `/`. Barra invertida e `:` têm significado especial no Windows. */
function hasUnsafeSegment(requested: string): boolean {
  return (
    /[\\:\0]/.test(requested) ||
    requested.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')
  )
}

function isInside(root: string, path: string): boolean {
  const fromRoot = relative(root, path)
  return fromRoot !== '' && fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot)
}

/** Acha um áudio dentro de `root`. `requested` é relativo, já decodificado e separado por `/`. */
export async function resolveAudioPath(root: string, requested: string): Promise<ResolvedAudio> {
  if (hasUnsafeSegment(requested)) return { status: 'forbidden' }

  try {
    // Os caminhos reais revelam links simbólicos que saem da pasta.
    const realRoot = await realpath(root)
    const path = await realpath(join(realRoot, requested))
    const contentType = CONTENT_TYPES[extname(path).toLowerCase()]
    if (!isInside(realRoot, path) || !contentType) return { status: 'forbidden' }
    return { status: 'found', path, contentType }
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') return { status: 'not-found' }
    throw error
  }
}
