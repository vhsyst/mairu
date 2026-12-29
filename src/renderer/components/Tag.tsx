import type { ReactNode } from 'react'

const TONES = {
  soft: 'bg-soft',
  /** Sobre um card `soft`. */
  surface: 'bg-surface',
  /** Dentro do bloco de destaque. */
  inverse: 'bg-inverse-2 text-on-inverse',
}

export function Tag({ tone = 'soft', children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <span
      className={`inline-flex h-7.5 shrink-0 items-center rounded-full px-3 text-caption font-semibold ${TONES[tone]}`}
    >
      {children}
    </span>
  )
}
