import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import head from '../assets/mairu-cabeca-fundo-claro.svg'
import darkHead from '../assets/mairu-cabeca-fundo-roxo-escuro.svg'
import logo from '../assets/mairu-logo-fundo-claro.svg'
import darkLogo from '../assets/mairu-logo-fundo-roxo-escuro.svg'
import { useTexts } from './language-store'

export interface NavigationItem {
  name: string
  icon: LucideIcon
  active: boolean
  onOpen: () => void
}

/**
 * Barra lateral com nomes, só com ícones ou, na janela estreita, fixa embaixo. `footerItem` e `children`
 * ficam no rodapé. Em janela baixa, a lateral rola, sem mostrar a barra de rolagem.
 */
export function Navigation({
  items,
  footerItem,
  children,
}: {
  items: NavigationItem[]
  footerItem: NavigationItem
  children: ReactNode
}) {
  const t = useTexts()
  return (
    <nav
      aria-label={t.navigation.label}
      className="fixed inset-x-4 bottom-4 z-10 flex h-17 items-center justify-between gap-1 rounded-full bg-surface p-2.5 shadow-raised sm:sticky sm:top-5 sm:h-[calc(100vh-2.5rem)] sm:flex-col sm:justify-start sm:overflow-x-hidden sm:overflow-y-auto sm:[scrollbar-width:none] sm:rounded-card sm:px-3.5 sm:pt-6 sm:pb-3.5 sm:shadow-rest lg:items-stretch lg:px-4 lg:pt-7 lg:pb-4"
    >
      <picture className="hidden shrink-0 sm:mb-5 sm:block lg:mb-6 lg:px-2">
        <source media="(min-width: 67.5rem) and (prefers-color-scheme: dark)" srcSet={darkLogo} />
        <source media="(min-width: 67.5rem)" srcSet={logo} />
        <source media="(prefers-color-scheme: dark)" srcSet={darkHead} />
        <img src={head} alt="Mairú" className="w-13 lg:w-42" />
      </picture>
      {items.map((item) => (
        <NavigationButton key={item.name} {...item} />
      ))}
      <NavigationButton {...footerItem} className="sm:mt-auto" />
      <div className="shrink-0 sm:mt-2">{children}</div>
    </nav>
  )
}

function NavigationButton({ name, icon: Icon, active, onOpen, className = '' }: NavigationItem & { className?: string }) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-current={active ? 'page' : undefined}
      title={name}
      onClick={onOpen}
      className={`group flex size-12 shrink-0 items-center gap-3 rounded-full p-1.5 font-medium text-ink-2 transition-colors duration-200 hover:bg-soft hover:text-ink aria-[current]:bg-accent aria-[current]:text-on-accent lg:w-full ${className}`}
    >
      <span className="springy grid size-9 shrink-0 place-items-center rounded-full bg-soft text-ink group-hover:scale-108 group-aria-[current]:bg-accent group-aria-[current]:text-on-accent lg:group-aria-[current]:bg-on-accent lg:group-aria-[current]:text-accent">
        <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className="hidden lg:block">{name}</span>
    </button>
  )
}
