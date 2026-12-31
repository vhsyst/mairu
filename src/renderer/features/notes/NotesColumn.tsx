import type { ReactNode, Ref } from 'react'
import { useTexts } from '../../components/language-store'

/**
 * Os post-its e os grifos, ao lado do texto ou, em janela estreita, depois dele. Escondida, ela continua
 * na página, para um texto não salvo não se perder (RF-20).
 */
export function NotesColumn({
  visible,
  ref,
  children,
}: {
  visible: boolean
  ref: Ref<HTMLElement>
  children: ReactNode
}) {
  const t = useTexts()
  return (
    <section
      ref={ref}
      hidden={!visible}
      tabIndex={-1}
      aria-labelledby="notes-title"
      className="flex min-w-0 scroll-mt-5 flex-col gap-4 rounded-card bg-surface p-3 shadow-rest outline-none lg:sticky lg:top-5 lg:max-h-[calc(100vh-2.5rem)] lg:overflow-y-auto"
    >
      <h2 id="notes-title" className="px-3 pt-2">
        {t.notes.title}
      </h2>
      {children}
    </section>
  )
}
