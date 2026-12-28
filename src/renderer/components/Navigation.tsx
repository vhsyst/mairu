import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import head from '../assets/mairu-cabeca-fundo-claro.svg'
import logo from '../assets/mairu-logo-fundo-claro.svg'

export interface NavigationItem {
  name: string
  icon: LucideIcon
  active: boolean
  onOpen: () => void
}

/** Barra lateral com nomes, só com ícones ou, na janela estreita, fixa embaixo. `children` é o rodapé. */
export function Navigation({ items, children }: { items: NavigationItem[]; children: ReactNode }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-4 bottom-4 z-10 flex h-17 items-center justify-between gap-1 rounded-full bg-surface p-2.5 shadow-raised sm:sticky sm:top-5 sm:h-[calc(100vh-2.5rem)] sm:flex-col sm:justify-start sm:rounded-card sm:px-3.5 sm:pt-6 sm:pb-3.5 sm:shadow-rest lg:items-stretch lg:px-4 lg:pt-7 lg:pb-4"
    >
      <picture className="hidden sm:mb-5 sm:block lg:mb-6 lg:px-2">
        <source media="(min-width: 67.5rem)" srcSet={logo} />
        <img src={head} alt="Mairú" className="w-13 lg:w-42" />
      </picture>
      {items.map(({ name, icon: Icon, active, onOpen }) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          aria-current={active ? 'page' : undefined}
          title={name}
          onClick={onOpen}
          className="group flex size-12 shrink-0 items-center gap-3 rounded-full p-1.5 font-medium text-ink-2 transition-colors duration-200 hover:bg-soft hover:text-ink aria-[current]:bg-accent aria-[current]:text-on-accent lg:w-full"
        >
          <span className="springy grid size-9 shrink-0 place-items-center rounded-full bg-soft text-ink group-hover:scale-108 group-aria-[current]:bg-accent group-aria-[current]:text-on-accent lg:group-aria-[current]:bg-on-accent lg:group-aria-[current]:text-accent">
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="hidden lg:block">{name}</span>
        </button>
      ))}
      <div className="sm:mt-auto">{children}</div>
    </nav>
  )
}
