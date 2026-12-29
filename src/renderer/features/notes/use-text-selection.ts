import { type RefObject, useEffect, useEffectEvent } from 'react'
import { readSelection, type SelectedText } from './text-highlight'

/** Avisa quando a seleção fica pronta, ao soltar o mouse, e com `null` quando ela some. */
export function useTextSelection(
  containerRef: RefObject<HTMLElement | null>,
  onChange: (selected: SelectedText | null) => void,
): void {
  const read = useEffectEvent(() => {
    if (containerRef.current) onChange(readSelection(containerRef.current))
  })

  useEffect(() => {
    let selecting = false
    const change = () => {
      if (!selecting) read()
    }
    const press = () => {
      selecting = true
    }
    const release = () => {
      selecting = false
      // Um clique sobre a seleção só a desfaz depois deste evento.
      setTimeout(change)
    }
    document.addEventListener('selectionchange', change)
    document.addEventListener('pointerdown', press)
    document.addEventListener('pointerup', release)
    document.addEventListener('pointercancel', release)
    return () => {
      document.removeEventListener('selectionchange', change)
      document.removeEventListener('pointerdown', press)
      document.removeEventListener('pointerup', release)
      document.removeEventListener('pointercancel', release)
    }
  }, [])
}
