import { describe, expect, it } from 'vitest'
import { type Backup, backupsToRemove, latestBackup, planBackup } from './backup'

const backup = (at: string, version = '0.2.0'): Backup => ({ at, version })
const now = (at: string, version = '0.2.0') => ({ at, version, dayStart: '04:00' })

describe('planBackup', () => {
  it('RN-87: copies once per study day, after opening', () => {
    const backups = [backup('2026-12-30T09:00:00')]
    expect(planBackup(backups, now('2026-12-30T23:00:00'))).toBe('none')
    // RN-22: de madrugada ainda é o dia anterior.
    expect(planBackup(backups, now('2026-12-31T03:59:59'))).toBe('none')
    expect(planBackup(backups, now('2026-12-31T04:00:00'))).toBe('after-opening')
  })

  it('RN-87: copies before a new version opens the vault, even on the same day', () => {
    const backups = [backup('2026-12-30T09:00:00', '0.1.0')]
    expect(planBackup(backups, now('2026-12-30T10:00:00'))).toBe('before-opening')
    expect(planBackup([...backups, backup('2026-12-30T10:00:00')], now('2026-12-30T11:00:00'))).toBe('none')
  })

  it('RN-87: copies before opening when there is no copy yet', () => {
    expect(planBackup([], now('2026-12-30T10:00:00'))).toBe('before-opening')
  })

  it('does not copy again and again after the clock was ahead', () => {
    const backups = [backup('2027-05-01T09:00:00'), backup('2026-12-30T09:00:00')]
    expect(planBackup(backups, now('2026-12-30T10:00:00'))).toBe('none')
    expect(planBackup(backups, now('2026-12-31T10:00:00'))).toBe('after-opening')
  })
})

describe('backupsToRemove', () => {
  const week = [1, 2, 3, 4, 5, 6, 7].map((day) => backup(`2026-12-0${day}T09:00:00`))

  it('RN-87: keeps the 7 most recent', () => {
    expect(backupsToRemove(week, week[6]!)).toEqual([])
    const created = backup('2026-12-08T09:00:00')
    expect(backupsToRemove([created, ...week], created)).toEqual([week[0]])
  })

  it('never removes the copy that was just made, even with the clock set back', () => {
    const created = backup('2026-11-01T09:00:00')
    expect(backupsToRemove([...week, created], created)).toEqual([week[0]])
  })
})

it('finds the most recent copy in any order', () => {
  const [older, newer] = [backup('2026-12-01T09:00:00'), backup('2026-12-02T09:00:00')]
  expect(latestBackup([newer, older])).toEqual(newer)
  expect(latestBackup([])).toBeNull()
})
