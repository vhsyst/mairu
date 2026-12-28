import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createAudioResponse } from './audio-response'

const bytes = Buffer.from(Array.from({ length: 1000 }, (_, index) => index % 251))
let base: string
let root: string

const request = (path: string, range: string | null = null) => createAudioResponse(root, path, range)
const bodyOf = async (response: Response) => Buffer.from(await response.arrayBuffer())

beforeAll(() => {
  base = mkdtempSync(join(tmpdir(), 'mairu-audio-'))
  root = join(base, 'vault')
  mkdirSync(join(root, 'audio', 'folder.mp3'), { recursive: true })
  mkdirSync(join(base, 'vault-other'))
  writeFileSync(join(root, 'audio', 'lição 1.mp3'), bytes)
  writeFileSync(join(root, 'audio', 'empty.mp3'), '')
  writeFileSync(join(root, 'notes.md'), 'private')
  writeFileSync(join(base, 'outside.mp3'), bytes)
  writeFileSync(join(base, 'vault-other', 'outside.mp3'), bytes)
  // No Windows, `junction` não exige permissão de administrador.
  symlinkSync(join(base, 'vault-other'), join(root, 'linked'), 'junction')
})

afterAll(() => rmSync(base, { recursive: true, force: true }))

describe('byte ranges', () => {
  it('sends the whole file and announces range support', async () => {
    const response = await request('audio/lição 1.mp3')
    expect(response.status).toBe(200)
    expect(response.headers.get('Accept-Ranges')).toBe('bytes')
    expect(response.headers.get('Content-Length')).toBe('1000')
    expect(response.headers.get('Content-Type')).toBe('audio/mpeg')
    expect(await bodyOf(response)).toEqual(bytes)
  })

  it.each([
    ['bytes=0-', 0, 999],
    ['bytes=0-0', 0, 0],
    ['bytes=200-299', 200, 299],
    ['bytes=990-', 990, 999],
    ['bytes=990-5000', 990, 999],
    ['bytes=-10', 990, 999],
    ['bytes=-5000', 0, 999],
  ])('answers %s with the exact bytes', async (range, start, end) => {
    const response = await request('audio/lição 1.mp3', range)
    expect(response.status).toBe(206)
    expect(response.headers.get('Content-Range')).toBe(`bytes ${start}-${end}/1000`)
    expect(response.headers.get('Content-Length')).toBe(String(end - start + 1))
    expect(await bodyOf(response)).toEqual(bytes.subarray(start, end + 1))
  })

  it.each(['bytes=1000-', 'bytes=-0'])('refuses %s as unsatisfiable', async (range) => {
    const response = await request('audio/lição 1.mp3', range)
    expect(response.status).toBe(416)
    expect(response.headers.get('Content-Range')).toBe('bytes */1000')
  })

  it.each(['bytes=-', 'bytes=9-2', 'items=0-1', 'bytes=0-1,5-6'])('ignores %s', async (range) => {
    const response = await request('audio/lição 1.mp3', range)
    expect(response.status).toBe(200)
    expect(await bodyOf(response)).toEqual(bytes)
  })

  it('handles an empty file', async () => {
    const response = await request('audio/empty.mp3')
    expect(response.status).toBe(200)
    expect(await bodyOf(response)).toHaveLength(0)
    expect((await request('audio/empty.mp3', 'bytes=0-')).status).toBe(416)
  })
})

describe('access outside the folder', () => {
  it.each([
    '../outside.mp3',
    'audio/../../outside.mp3',
    '..\\outside.mp3',
    '../vault-other/outside.mp3',
    'linked/outside.mp3',
    '/etc/audio.mp3',
    '//server/share/audio.mp3',
    'C:/audio.mp3',
    'audio/lição 1.mp3:stream',
    'audio/\0.mp3',
    '',
  ])('refuses %j', async (path) => {
    expect((await request(path)).status).toBe(403)
  })

  it('refuses the absolute path of a real file', async () => {
    expect((await request(join(base, 'outside.mp3'))).status).toBe(403)
  })

  it('refuses files that are not audio', async () => {
    expect((await request('notes.md')).status).toBe(403)
  })
})

it.each(['audio/missing.mp3', 'audio/folder.mp3'])('does not find %s', async (path) => {
  expect((await request(path)).status).toBe(404)
})
