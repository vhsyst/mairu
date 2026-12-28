import { protocol } from 'electron'
import { createAudioResponse } from '../infrastructure/audio/audio-response'

const SCHEME = 'media'
const HOST = 'vault'

/** Precisa rodar antes do evento `ready`. */
export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: SCHEME, privileges: { standard: true, secure: true, stream: true } },
  ])
}

/** Serve `media://vault/<caminho>`. `getRoot` devolve a pasta aberta, ou `null` se não há nenhuma. */
export function handleMediaRequests(getRoot: () => string | null): void {
  protocol.handle(SCHEME, async (request) => {
    const url = new URL(request.url)
    const root = getRoot()
    if (!root || url.host !== HOST) return new Response(null, { status: 404 })

    let path: string
    try {
      path = decodeURIComponent(url.pathname.slice(1))
    } catch {
      return new Response(null, { status: 400 })
    }

    try {
      return await createAudioResponse(root, path, request.headers.get('Range'))
    } catch (error) {
      console.error('Falha ao ler o áudio:', error)
      return new Response(null, { status: 500 })
    }
  })
}
