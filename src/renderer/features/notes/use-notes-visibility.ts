import { useEffect, useState, useSyncExternalStore } from 'react'

/** O ponto `lg`: a partir dele, a coluna cabe ao lado do texto. */
const WIDE = '(min-width: 67.5rem)'

function watchWidth(onChange: () => void): () => void {
  const query = matchMedia(WIDE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * Se as notas aparecem (RF-20). Na janela larga, a escolha fica guardada na máquina. Na estreita, elas
 * começam recolhidas a cada história (RNF-06).
 */
export function useNotesVisibility() {
  const wide = useSyncExternalStore(watchWidth, () => matchMedia(WIDE).matches)
  /** `null` até a escolha ser lida. */
  const [beside, setBeside] = useState<boolean | null>(null)
  const [below, setBelow] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    window.mairu.reading.showNotesVisibility().then(
      (visible) => active && setBeside(visible),
      () => active && setBeside(true),
    )
    return () => {
      active = false
    }
  }, [])

  const visible = wide ? beside === true : below

  function toggle() {
    if (!wide) return setBelow(!visible)
    setBeside(!visible)
    window.mairu.reading.saveNotesVisibility(!visible).then(
      () => setFailed(false),
      () => setFailed(true),
    )
  }

  return { ready: beside !== null, wide, visible, failed, toggle }
}
