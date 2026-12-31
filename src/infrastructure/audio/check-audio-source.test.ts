import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { checkAudioSource } from './check-audio-source'

let folder: string
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'mairu-audio-source-'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const makeFile = (name: string) => {
  writeFileSync(join(folder, name), 'sound')
  return join(folder, name)
}

it('F-03: accepts every audio type, in any letter case', async () => {
  for (const name of ['a.mp3', 'b.M4A', 'c.ogg', 'd.opus', 'e.WAV', 'f.flac'])
    expect(await checkAudioSource(makeFile(name)), name).toBe('accepted')
})

it('F-03: refuses another type and a file without an extension', async () => {
  expect(await checkAudioSource(makeFile('a.txt'))).toBe('unsupported')
  expect(await checkAudioSource(makeFile('mp3'))).toBe('unsupported')
})

it('F-03: refuses a folder, even when it is named like an audio', async () => {
  mkdirSync(join(folder, 'lesson.mp3'))
  expect(await checkAudioSource(join(folder, 'lesson.mp3'))).toBe('folder')
})

it('F-03: refuses a file that is gone, and one that has no path', async () => {
  expect(await checkAudioSource(join(folder, 'none.mp3'))).toBe('missing')
  expect(await checkAudioSource('')).toBe('missing')
})
