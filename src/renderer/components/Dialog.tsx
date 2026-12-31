import { type ReactNode, useLayoutEffect, useRef } from 'react'

/** Uma janela sobre a tela, aberta enquanto estiver montada. Ao sair, o foco volta para onde estava. */
export function Dialog({
  labelledBy,
  wide = false,
  onClose,
  children,
}: {
  labelledBy: string
  /** 640 px, para uma lista de resultados. */
  wide?: boolean
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    // Só fechar devolve o foco: tirar o elemento da página, não.
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      // O aviso chega depois: no modo estrito do React, ela já foi aberta de novo.
      onClose={() => !ref.current?.open && onClose()}
      aria-labelledby={labelledBy}
      className={`m-auto ${wide ? 'w-160' : 'w-120'} max-w-[calc(100vw-2rem)] rounded-dialog bg-surface p-5 text-ink shadow-raised inset-ring inset-ring-raise transition-[opacity,scale] duration-360 ease-smooth backdrop:bg-backdrop sm:p-7 starting:scale-96 starting:opacity-0`}
    >
      {children}
    </dialog>
  )
}
