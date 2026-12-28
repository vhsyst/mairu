import type { ReactNode } from 'react'
import mascot from '../assets/mairu-mascote-animada-clara.svg'
import { Card } from './Card'

/** O lugar de uma lista ainda vazia: a mascote, uma frase, um apoio e como começar. */
export function EmptyState({ title, children, action }: { title: string; children: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-5 text-center">
      <img src={mascot} alt="" className="h-48" />
      <div className="flex flex-col gap-2">
        <p className="font-display text-phrase font-bold text-balance text-accent">{title}</p>
        <p className="text-ink-2">{children}</p>
      </div>
      {action}
    </Card>
  )
}
