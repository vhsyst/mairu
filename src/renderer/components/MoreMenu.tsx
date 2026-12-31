import { type ComponentProps, type KeyboardEvent, useId, useRef } from 'react'
import { IconButton } from './IconButton'
import { type Icon, MoreIcon } from './icons'

export interface MenuAction {
  name: string
  icon: Icon
  /** A tecla que faz o mesmo, mostrada ao lado. */
  shortcut?: string
  onSelect: () => void
}

/**
 * O botão "Mais", com as ações menos usadas de um item. Só o use para juntar duas ou mais: um menu
 * de uma ação só esconde o que caberia em um botão.
 */
export function MoreMenu({
  label,
  tone,
  actions,
}: {
  label: string
  tone?: ComponentProps<typeof IconButton>['tone']
  actions: readonly MenuAction[]
}) {
  const id = useId()
  const menuRef = useRef<HTMLDivElement>(null)
  const items = () => [...(menuRef.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]

  function moveFocus(event: KeyboardEvent) {
    // Fechar devolve o foco ao botão, e o Tab segue a partir dele.
    if (event.key === 'Tab') return menuRef.current?.hidePopover()
    const all = items()
    const current = all.indexOf(document.activeElement as HTMLElement)
    const next = {
      ArrowDown: (current + 1) % all.length,
      ArrowUp: (Math.max(current, 0) - 1 + all.length) % all.length,
      Home: 0,
      End: all.length - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    all[next]?.focus()
  }

  return (
    <>
      <IconButton icon={MoreIcon} label={label} {...(tone && { tone })} popoverTarget={id} aria-haspopup="menu" />
      {/* O popover nativo já fecha com Esc ou com um clique fora. */}
      <div
        ref={menuRef}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        onKeyDown={moveFocus}
        onToggle={(event) => event.newState === 'open' && items()[0]?.focus()}
        className="fixed inset-auto m-0 my-1 min-w-56 max-w-[calc(100vw-2rem)] rounded-note bg-surface p-1.5 text-base font-normal text-ink shadow-raised inset-ring inset-ring-raise transition-[opacity,scale] duration-200 ease-smooth [position-area:bottom_span-left] [position-try-fallbacks:top_span-left] starting:scale-96 starting:opacity-0"
      >
        {actions.map(({ name, icon: ActionIcon, shortcut, onSelect }) => (
          <button
            key={name}
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-keyshortcuts={shortcut}
            onClick={() => {
              // Antes da ação: um diálogo devolve o foco a quem o tinha ao abrir, o botão "Mais".
              menuRef.current?.hidePopover()
              onSelect()
            }}
            className="flex h-11 w-full items-center gap-3 rounded-inner px-3 text-left font-medium whitespace-nowrap transition-colors duration-200 hover:bg-soft focus-visible:-outline-offset-2"
          >
            <ActionIcon size={20} aria-hidden="true" className="shrink-0 text-ink-2" />
            <span className="flex-1">{name}</span>
            {shortcut && (
              <kbd aria-hidden="true" className="font-sans text-caption text-ink-2">
                {shortcut}
              </kbd>
            )}
          </button>
        ))}
      </div>
    </>
  )
}
