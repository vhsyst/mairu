import type { ComponentProps } from 'react'
import { Spots } from './Spots'

const TONES = {
  surface: 'bg-surface p-5.5 shadow-rest sm:p-7',
  /** Conteúdo concluído ou secundário. */
  soft: 'bg-soft p-5.5 sm:p-7',
  /** O item em que você está. */
  current: 'bg-surface p-5.5 shadow-rest ring-2 ring-accent sm:p-7',
  /** O bloco de destaque, com as manchas. No máximo um por tela. */
  inverse: 'relative isolate overflow-hidden bg-inverse p-5.5 text-on-inverse [--focus:var(--on-inverse)] sm:p-8',
}

/** `className` é só para a disposição do conteúdo. */
export function Card({
  tone = 'surface',
  spots = 'scattered',
  className = '',
  children,
  ...props
}: ComponentProps<'section'> & { tone?: keyof typeof TONES; spots?: ComponentProps<typeof Spots>['place'] }) {
  return (
    <section {...props} className={`min-w-0 rounded-card transition-[background-color,box-shadow] duration-200 ${TONES[tone]} ${className}`}>
      {tone === 'inverse' && <Spots place={spots} />}
      {children}
    </section>
  )
}
