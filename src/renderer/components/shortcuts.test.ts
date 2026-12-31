import { expect, it } from 'vitest'
import { findShortcut, type Focus } from './shortcuts'

const press = (key: string, held: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...held,
})
const find = (key: string, focus: Focus = null, covered = false) => findShortcut(press(key), focus, covered)

it('RN-59, RN-60: finds the one-letter shortcuts, also with Caps Lock and over a button or the audio bar', () => {
  expect(['r', 'R', 'e', 'E', '?'].map((key) => find(key))).toEqual(['replay', 'replay', 'edit', 'edit', 'help'])
  expect(find('r', 'button')).toBe('replay')
  expect(find('e', 'input')).toBe('edit')
})

it('RN-61: ignores them while typing, in a list and under a dialog', () => {
  for (const key of ['r', 'e', '?', '1', ' ', 'ArrowLeft']) {
    expect(find(key, 'text'), key).toBeNull()
    expect(find(key, 'list'), key).toBeNull()
    expect(find(key, null, true), key).toBeNull()
  }
})

it('RN-61: ignores them with Ctrl, Alt or Cmd', () => {
  for (const held of ['ctrlKey', 'altKey', 'metaKey'])
    for (const key of ['r', 'e', '1']) expect(findShortcut(press(key, { [held]: true }), null, false)).toBeNull()
})

it('leaves the space to the buttons and the arrows to the audio bar', () => {
  expect([find(' '), find(' ', 'button'), find(' ', 'input')]).toEqual(['flip', null, null])
  expect([find('ArrowRight', 'button'), find('ArrowRight', 'input')]).toEqual(['next', null])
  expect(findShortcut(press('ArrowRight', { shiftKey: true }), null, false)).toBeNull()
})

it('leaves Ctrl+Z to the text being written', () => {
  const undo = press('z', { ctrlKey: true })
  expect(findShortcut(undo, null, false)).toBe('undo')
  expect(findShortcut(undo, 'text', false)).toBeNull()
  expect(findShortcut(undo, null, true)).toBeNull()
  expect(findShortcut(press('Z', { ctrlKey: true, shiftKey: true }), null, false)).toBeNull()
})

it('opens the search while typing, but not under a dialog', () => {
  const search = press('f', { ctrlKey: true })
  expect([findShortcut(search, null, false), findShortcut(search, 'text', false)]).toEqual(['search', 'search'])
  expect(findShortcut(press('F', { metaKey: true }), 'list', false)).toBe('search')
  expect(findShortcut(search, 'text', true)).toBeNull()
  expect(find('f')).toBeNull()
})

it('RF-14: changes the font size from anywhere', () => {
  const sizes = ['-', '+', '=', '0'].map((key) => findShortcut(press(key, { ctrlKey: true }), 'text', true))
  expect(sizes).toEqual(['smallerFont', 'largerFont', 'largerFont', 'resetFont'])
  expect(find('-')).toBeNull()
})
