import { type MouseEvent, type ReactNode, useState } from 'react'
import { useTexts } from './language-store'

/** Abre no navegador do sistema. Um endereço que não é da web aparece só como texto. */
export function ExternalLink({ href, children }: { href: string | undefined; children: ReactNode }) {
  const t = useTexts()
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
        className="rounded-check font-semibold break-words underline underline-offset-3 hover:no-underline"
      >
        {children}
      </a>
      {failed && (
        <span role="alert" className="font-semibold">
          {' '}
          {t.common.linkFailed}
        </span>
      )}
    </>
  )
}
