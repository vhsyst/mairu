import type { LucideIcon } from 'lucide-react'

/** Leva a um item ligado, como a história de um deck. Um nome longo é cortado e aparece inteiro com o mouse. */
export function LinkPill({ icon: Icon, name, onOpen }: { icon: LucideIcon; name: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      title={name}
      onClick={onOpen}
      className="springy inline-flex h-12 max-w-full min-w-0 items-center gap-2.5 rounded-full bg-surface px-5 font-semibold text-accent shadow-rest hover:bg-soft"
    >
      <Icon size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <span className="truncate">{name}</span>
    </button>
  )
}
