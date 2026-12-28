import { expect, it } from 'vitest'
import { addRecentVault, removeRecentVault } from './recent-vaults'

const keyOf = (path: string) => path.toLowerCase()
const english = { path: 'C:/vaults/English', name: 'Inglês' }
const french = { path: 'C:/vaults/French', name: 'Francês' }

it('RN-46: keeps the last used vault first', () => {
  const vaults = addRecentVault(addRecentVault([], english, keyOf), french, keyOf)
  expect(vaults).toEqual([french, english])
  expect(addRecentVault(vaults, english, keyOf)).toEqual([english, french])
})

it('does not repeat a folder, and keeps its newest name', () => {
  const renamed = { path: 'c:/VAULTS/english', name: 'English' }
  expect(addRecentVault([french, english], renamed, keyOf)).toEqual([renamed, french])
})

it('removes only the given folder', () => {
  expect(removeRecentVault([french, english], 'c:/vaults/FRENCH', keyOf)).toEqual([english])
  expect(removeRecentVault([english], 'C:/other', keyOf)).toEqual([english])
})
