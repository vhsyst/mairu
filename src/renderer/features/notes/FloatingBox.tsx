import { type ComponentProps, useLayoutEffect, useRef } from 'react'
import { placeBeside } from './place-beside'

/**
 * Uma caixa ao lado de um trecho, sempre dentro da janela, aberta enquanto estiver montada. `anchor` diz
 * onde o trecho está agora. Sem ele, a caixa fica onde estava.
 */
export function FloatingBox({
  anchor,
  prefer,
  className,
  ref,
  ...props
}: ComponentProps<'div'> & { anchor: () => DOMRect | null; prefer: 'above' | 'below' }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef(anchor)

  useLayoutEffect(() => {
    anchorRef.current = anchor
  })

  useLayoutEffect(() => {
    const box = boxRef.current
    if (!box) return
    const place = () => {
      const area = anchorRef.current()
      if (!area) return
      const viewport = { width: document.documentElement.clientWidth, height: window.innerHeight }
      const { left, top } = placeBeside(area, { width: box.offsetWidth, height: box.offsetHeight }, viewport, prefer)
      box.style.left = `${left}px`
      box.style.top = `${top}px`
    }
    // Manual, porque o automático fecharia com um clique fora, mesmo com uma nota não salva.
    box.showPopover()
    place()
    const resized = new ResizeObserver(place)
    resized.observe(box)
    // O tamanho da fonte ou um aviso novo empurram o trecho.
    resized.observe(document.body)
    window.addEventListener('scroll', place, { capture: true, passive: true })
    window.addEventListener('resize', place)
    return () => {
      resized.disconnect()
      window.removeEventListener('scroll', place, { capture: true })
      window.removeEventListener('resize', place)
    }
  }, [prefer])

  return (
    <div
      {...props}
      ref={(element) => {
        boxRef.current = element
        if (typeof ref === 'function') ref(element)
        else if (ref) ref.current = element
      }}
      popover="manual"
      className={`fixed inset-auto m-0 max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto shadow-raised inset-ring inset-ring-raise transition-[opacity,scale] duration-360 ease-smooth starting:scale-90 starting:opacity-0 ${className ?? ''}`}
    />
  )
}
