import { create } from 'zustand'

interface FileDrag {
  /** Há um arquivo do computador sendo arrastado sobre a janela. */
  active: boolean
  /** O `data-drop-zone` da área sob o cursor. */
  zone: string | null
}

const IDLE: FileDrag = { active: false, zone: null }

export const useFileDrag = create<FileDrag>(() => IDLE)

/** Arrastar um texto de um campo para outro continua funcionando. */
const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false

const zoneUnder = (event: DragEvent) =>
  event.target instanceof Element
    ? (event.target.closest<HTMLElement>('[data-drop-zone]')?.dataset['dropZone'] ?? null)
    : null

/**
 * Acompanha os arquivos arrastados sobre a janela inteira. Fora de uma área, soltar não faz nada: sem
 * isto, o Chromium tentaria abrir o arquivo. Devolve a função que para de acompanhar.
 */
export function followFileDrag(): () => void {
  const listeners = new AbortController()
  const { signal } = listeners

  function follow(event: DragEvent) {
    if (!hasFiles(event)) return
    event.preventDefault()
    const zone = zoneUnder(event)
    if (event.dataTransfer) event.dataTransfer.dropEffect = zone === null ? 'none' : 'copy'
    // O `dragover` se repete com o cursor parado.
    const current = useFileDrag.getState()
    if (!current.active || current.zone !== zone) useFileDrag.setState({ active: true, zone })
  }

  window.addEventListener('dragenter', follow, { signal })
  window.addEventListener('dragover', follow, { signal })
  window.addEventListener(
    'dragleave',
    // Sem `relatedTarget`, o cursor saiu da janela ou o arrasto foi cancelado.
    (event) => event.relatedTarget === null && useFileDrag.setState(IDLE),
    { signal },
  )
  window.addEventListener(
    'drop',
    (event) => {
      if (hasFiles(event)) event.preventDefault()
      useFileDrag.setState(IDLE)
    },
    { signal },
  )
  return () => {
    listeners.abort()
    useFileDrag.setState(IDLE)
  }
}
