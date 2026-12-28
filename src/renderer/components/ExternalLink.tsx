import { type MouseEvent, type ReactNode, useState } from 'react'

/** Abre no navegador do sistema. Um endereço que não é da web aparece só como texto. */
export function ExternalLink({ href, children }: { href: string | undefined; children: ReactNode }) {
  const [failed, setFailed] = useState(false)
  if (!href || !/^https?:\/\//i.test(href)) return children

  function open(event: MouseEvent) {
    event.preventDefault()
    setFailed(false)
    window.mairu.links.open(href!).catch(() => setFailed(true))
  }

  return (
    <>
      <a
        href={href}
        title={href}
        onClick={open}
        className="break-words underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
      >
        {children}
      </a>
      {failed && (
        <span role="alert" className="text-red-800">
          {' '}
          (não foi possível abrir o link)
        </span>
      )}
    </>
  )
}
