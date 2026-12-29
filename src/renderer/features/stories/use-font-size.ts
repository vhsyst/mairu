import { useEffect, useState } from 'react'
import type { FontSizeChange, FontSizeState } from '../../../shared/ipc'

/** Se a leitura do ajuste falhar, a história ainda abre. */
const FALLBACK: FontSizeState = { size: 20, canIncrease: true, canDecrease: true }

/** Teclas com `Ctrl`, ou `Cmd` no macOS. O `=` é o `+` sem o Shift. */
const SHORTCUTS: Record<string, FontSizeChange> = { '+': 'increase', '=': 'increase', '-': 'decrease', '0': 'reset' }

/** O tamanho do texto das histórias, com os atalhos (RF-14). `null` até ele ser lido. */
export function useFontSize() {
  const [fontSize, setFontSize] = useState<FontSizeState | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    window.mairu.reading.showFontSize().then(
      (state) => active && setFontSize(state),
      () => active && setFontSize(FALLBACK),
    )
    return () => {
      active = false
    }
  }, [])

  async function change(change: FontSizeChange) {
    try {
      setFontSize(await window.mairu.reading.changeFontSize(change))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const shortcut = SHORTCUTS[event.key]
      if (!shortcut || event.altKey || !(event.ctrlKey || event.metaKey)) return
      // Sem isto, o menu do Electron também daria zoom na janela.
      event.preventDefault()
      void change(shortcut)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return { fontSize, failed, change }
}
