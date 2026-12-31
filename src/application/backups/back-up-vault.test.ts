import { expect, it } from 'vitest'
import type { Backup } from '../../domain/backups/backup'
import type { BackupsPort } from '../ports'
import { backUpVault } from './back-up-vault'

const week: Backup[] = [1, 2, 3, 4, 5, 6, 7].map((day) => ({ at: `2026-12-0${day}T09:00:00`, version: '0.2.0' }))
const now = { now: new Date('2026-12-08T09:00:00'), version: '0.2.0', dayStart: '04:00' }
const failure = () => Promise.reject(new Error('disk full'))

function setup(change: Partial<BackupsPort> = {}) {
  const steps: string[] = []
  const backups: BackupsPort = {
    list: async () => week,
    copy: async ({ at }) => void steps.push(`copy ${at}`),
    complete: async ({ at }) => void steps.push(`complete ${at}`),
    remove: async ({ at }) => void steps.push(`remove ${at}`),
    ...change,
  }
  return { steps, backups }
}

it('RN-87: removes the oldest copy only after the new one is ready', async () => {
  const { steps, backups } = setup()
  expect(await backUpVault(backups, now, { onCopied: () => steps.push('copied') })).toBe('2026-12-08T09:00:00')
  expect(steps).toEqual([
    'copy 2026-12-08T09:00:00',
    'copied',
    'complete 2026-12-08T09:00:00',
    'remove 2026-12-01T09:00:00',
  ])
})

it.each(['copy', 'complete'] as const)('RN-87: a failure in %s does not remove the good copies', async (step) => {
  const { steps, backups } = setup({ [step]: failure })
  await expect(backUpVault(backups, now)).rejects.toThrow('disk full')
  expect(steps.filter((text) => text.startsWith('remove'))).toEqual([])
})

it('RN-87: does nothing when today is already copied', async () => {
  const { steps, backups } = setup()
  expect(await backUpVault(backups, { ...now, now: new Date('2026-12-07T20:00:00') })).toBe(week[6]!.at)
  expect(steps).toEqual([])
})

it('counts as done when only removing the old copy fails', async () => {
  const { backups } = setup({ remove: failure })
  expect(await backUpVault(backups, now)).toBe('2026-12-08T09:00:00')
})
