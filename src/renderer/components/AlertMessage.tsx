import { CircleAlert } from 'lucide-react'

/** Um aviso de falha, lido na hora pelo leitor de tela. Deixe-o na tela mesmo sem texto. */
export function AlertMessage({ children }: { children: string | false | null | undefined }) {
  return (
    <p role="alert" className="flex min-w-0 items-start gap-2 text-sm font-semibold empty:hidden">
      {children && (
        <>
          <CircleAlert size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 break-words">{children}</span>
        </>
      )}
    </p>
  )
}
