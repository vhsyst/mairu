import { expect, it, vi } from 'vitest'
import {
  audioUrl,
  claimPlayback,
  formatPlaybackTime,
  formatPreciseTime,
  pausePlayback,
  playableRange,
  registerPlayer,
  replayAudio,
} from './audio-playback'

it('RN-36: pauses the previous audio when another one starts', () => {
  const [first, second] = [{ pause: vi.fn() }, { pause: vi.fn() }]
  claimPlayback(first)
  claimPlayback(first)
  expect(first.pause).not.toHaveBeenCalled()

  claimPlayback(second)
  expect(first.pause).toHaveBeenCalledOnce()
  expect(second.pause).not.toHaveBeenCalled()

  pausePlayback()
  expect(first.pause).toHaveBeenCalledOnce()
  expect(second.pause).toHaveBeenCalledOnce()
})

it('RN-59: replays the last audio used on the screen, or the current one if none played', () => {
  const [first, second] = [{ pause: vi.fn() }, { pause: vi.fn() }]
  const [restartFirst, restartSecond] = [vi.fn(), vi.fn()]
  const removeFirst = registerPlayer(first, restartFirst)
  const removeSecond = registerPlayer(second, restartSecond)
  replayAudio(second)
  expect(restartSecond).toHaveBeenCalledOnce()

  claimPlayback(first)
  replayAudio(second)
  expect(restartFirst).toHaveBeenCalledOnce()

  // O card mudou: o áudio do anterior saiu da tela.
  removeFirst()
  replayAudio(second)
  expect(restartFirst).toHaveBeenCalledOnce()
  expect(restartSecond).toHaveBeenCalledTimes(2)

  removeSecond()
  replayAudio(null)
  replayAudio(second)
  expect(restartSecond).toHaveBeenCalledTimes(2)
})

it('escapes each part of the path, but not the slashes', () => {
  expect(audioUrl('audio/climb-5a6b7c8d.mp3')).toBe('media://vault/audio/climb-5a6b7c8d.mp3')
  expect(audioUrl('audio/lição 1#a?.mp3')).toBe('media://vault/audio/li%C3%A7%C3%A3o%201%23a%3F.mp3')
})

it('formats the time', () => {
  expect([0, 9.99, 75.8, 600, 3600, 3725].map(formatPlaybackTime)).toEqual([
    '0:00',
    '0:09',
    '1:15',
    '10:00',
    '1:00:00',
    '1:02:05',
  ])
})

it('formats the time with tenths of a second', () => {
  expect([0, 12.4, 59.96, 75.84].map((time) => formatPreciseTime(time, ','))).toEqual(['0:00,0', '0:12,4', '1:00,0', '1:15,8'])
})

it('RN-70: plays the whole audio if the clip goes past its end', () => {
  expect(playableRange({ start: 2, end: 5.5 }, 20)).toEqual({ start: 2, end: 5.5 })
  // A duração real quase nunca cai em um décimo exato.
  expect(playableRange({ start: 2, end: 20 }, 19.96)).toEqual({ start: 2, end: 19.96 })
  expect(playableRange({ start: 2, end: 20.2 }, 20)).toEqual({ start: 0, end: 20 })
  expect(playableRange({ start: 20, end: 20.1 }, 20)).toEqual({ start: 0, end: 20 })
  expect(playableRange(null, 20)).toEqual({ start: 0, end: 20 })
})
