import { useLayoutEffect, useRef } from 'react'

export type ShortcutId =
  | 'flip'
  | 'rate'
  | 'undo'
  | 'previous'
  | 'next'
  | 'replay'
  | 'edit'
  | 'translation'
  | 'help'
  | 'search'
  | 'smallerFont'
  | 'largerFont'
  | 'resetFont'

/** O que tem o foco: onde se digita, uma lista de opções, outro campo, como a barra do player, ou um botão. */
export type Focus = 'text' | 'list' | 'input' | 'button' | null

interface Shortcut {
  /** Em minúsculas, como em `KeyboardEvent.key`. */
  keys: readonly string[]
  /** Com `Ctrl`, ou `Cmd` no macOS. Sem isto, a tecla só vale sozinha (RN-61). */
  ctrl?: true
  /** Vale também ao digitar e com um diálogo aberto. */
  anywhere?: true
  /** Vale também ao digitar, mas não com um diálogo aberto. */
  whileTyping?: true
  /** O Shift muda o sentido da tecla. */
  noShift?: true
  /** Segurar a tecla repete a ação. */
  repeats?: true
  /** Os focos que já usam a tecla, além de `text` e `list`. */
  usedBy?: readonly Focus[]
}

/** Todos os atalhos do app. Um novo também entra em `ShortcutsDialog`. */
const SHORTCUTS: Record<ShortcutId, Shortcut> = {
  flip: { keys: [' '], usedBy: ['input', 'button'] },
  rate: { keys: ['1', '2', '3', '4'] },
  undo: { keys: ['z'], ctrl: true, noShift: true },
  previous: { keys: ['arrowleft'], noShift: true, repeats: true, usedBy: ['input'] },
  next: { keys: ['arrowright'], noShift: true, repeats: true, usedBy: ['input'] },
  replay: { keys: ['r'] },
  edit: { keys: ['e'] },
  translation: { keys: ['t'] },
  help: { keys: ['?'] },
  search: { keys: ['f'], ctrl: true, noShift: true, whileTyping: true },
  smallerFont: { keys: ['-'], ctrl: true, anywhere: true, repeats: true },
  // O `=` é o `+` sem o Shift.
  largerFont: { keys: ['+', '='], ctrl: true, anywhere: true, repeats: true },
  resetFont: { keys: ['0'], ctrl: true, anywhere: true, repeats: true },
}

type KeyPress = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>

/** O atalho de uma tecla, ou `null` se ela não é um ou se o foco a usa para outra coisa. */
export function findShortcut(press: KeyPress, focus: Focus, covered: boolean): ShortcutId | null {
  const key = press.key.toLowerCase()
  const ctrl = press.ctrlKey || press.metaKey
  if (press.altKey) return null
  for (const [id, shortcut] of Object.entries(SHORTCUTS) as [ShortcutId, Shortcut][]) {
    if (!shortcut.keys.includes(key) || ctrl !== (shortcut.ctrl ?? false)) continue
    if (shortcut.noShift && press.shiftKey) continue
    if (shortcut.anywhere) return id
    if (shortcut.whileTyping) return covered ? null : id
    if (covered || focus === 'text' || focus === 'list' || shortcut.usedBy?.includes(focus)) return null
    return id
  }
  return null
}

const NOT_TYPED = ['range', 'checkbox', 'radio', 'button', 'submit']

function focusOf(target: EventTarget | null): Focus {
  const control = target instanceof Element ? target.closest('input, textarea, select, button, a, [contenteditable]') : null
  if (!control) return null
  if (control instanceof HTMLInputElement) return NOT_TYPED.includes(control.type) ? 'input' : 'text'
  if (control instanceof HTMLSelectElement) return 'list'
  return control.matches('button, a') ? 'button' : 'text'
}

/** Um diálogo, um menu ou uma nota aberta por cima da tela. */
const isCovered = () => document.querySelector('dialog[open], :popover-open') !== null

/** O que cada atalho faz agora. `key` é a tecla, em minúsculas. */
export type ShortcutActions = Partial<Record<ShortcutId, (key: string) => void>>

const registered: { current: ShortcutActions }[] = []

function handleKey(event: KeyboardEvent): void {
  if (event.isComposing) return
  const id = findShortcut(event, focusOf(event.target), isCovered())
  if (!id) return
  const action = registered.findLast(({ current }) => current[id])?.current[id]
  if (!action) return
  // Sem isto, o espaço rolaria a página, o menu do Electron daria zoom e o `e` sairia escrito no
  // campo que acabou de abrir.
  event.preventDefault()
  if (!event.repeat || SHORTCUTS[id].repeats) action(event.key.toLowerCase())
}

/** Liga atalhos enquanto o componente estiver na tela. Um que não vale agora pode vir `undefined`. */
export function useShortcuts(actions: { [Id in ShortcutId]?: ((key: string) => void) | undefined }): void {
  const actionsRef = useRef<ShortcutActions>({})
  // Antes de a tela aparecer: uma tecla logo em seguida ainda agiria sobre o que estava nela.
  useLayoutEffect(() => {
    actionsRef.current = actions as ShortcutActions
  })
  useLayoutEffect(() => {
    if (registered.length === 0) window.addEventListener('keydown', handleKey)
    registered.push(actionsRef)
    return () => {
      registered.splice(registered.indexOf(actionsRef), 1)
      if (registered.length === 0) window.removeEventListener('keydown', handleKey)
    }
  }, [])
}
