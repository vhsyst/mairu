import { useEffect, useState } from 'react'
import type { FontSizeChange, FontSizeState } from '../../../shared/ipc'
import { useShortcuts } from '../../components/shortcuts'

/** Se a leitura do ajuste falhar, a história ainda abre. */
const FALLBACK: FontSizeState = { size: 20, canIncrease: true, canDecrease: true }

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

  useShortcuts({
    smallerFont: () => void change('decrease'),
    largerFont: () => void change('increase'),
    resetFont: () => void change('reset'),
  })

  return { fontSize, failed, change }
}
