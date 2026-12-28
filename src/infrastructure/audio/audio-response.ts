import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { resolveAudioPath } from './resolve-audio-path'

type ByteRange = { start: number; end: number }

/**
 * Lê um `Range` de um intervalo só. `null` pede o arquivo inteiro: é o que o HTTP manda
 * fazer com um cabeçalho ausente ou que não entendemos.
 */
function parseRange(header: string | null, size: number): ByteRange | 'unsatisfiable' | null {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header?.trim() ?? '')
  if (!match || (!match[1] && !match[2])) return null

  if (!match[1]) {
    const length = Number(match[2])
    if (length === 0 || size === 0) return 'unsatisfiable'
    return { start: Math.max(0, size - length), end: size - 1 }
  }

  const start = Number(match[1])
  const end = match[2] ? Number(match[2]) : size - 1
  if (match[2] && end < start) return null
  if (start >= size) return 'unsatisfiable'
  return { start, end: Math.min(end, size - 1) }
}

/** Entrega um áudio de `root` em streaming, inteiro ou só o trecho pedido. */
export async function createAudioResponse(
  root: string,
  requested: string,
  rangeHeader: string | null,
): Promise<Response> {
  const audio = await resolveAudioPath(root, requested)
  if (audio.status === 'forbidden') return new Response(null, { status: 403 })
  if (audio.status === 'not-found') return new Response(null, { status: 404 })

  const file = await stat(audio.path)
  if (!file.isFile()) return new Response(null, { status: 404 })

  const { size } = file
  const range = parseRange(rangeHeader, size)
  if (range === 'unsatisfiable') {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
  }

  const { start, end } = range ?? { start: 0, end: size - 1 }
  const headers = new Headers({
    'Accept-Ranges': 'bytes',
    'Content-Length': String(end - start + 1),
    'Content-Type': audio.contentType,
  })
  if (range) headers.set('Content-Range', `bytes ${start}-${end}/${size}`)

  const body =
    size === 0 ? null : (Readable.toWeb(createReadStream(audio.path, { start, end })) as ReadableStream)
  return new Response(body, { status: range ? 206 : 200, headers })
}
