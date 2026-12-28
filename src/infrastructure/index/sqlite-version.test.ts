import { expect, it } from 'vitest'
import { readSqliteVersion } from './sqlite-version'

it('reads the version from the native SQLite module', () => {
  expect(readSqliteVersion()).toMatch(/^3\.\d+\.\d+$/)
})
