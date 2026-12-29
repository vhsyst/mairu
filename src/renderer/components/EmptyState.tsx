import type { ReactNode } from 'react'
import head from '../assets/mairu-cabeca-fundo-claro.svg'
import darkHead from '../assets/mairu-cabeca-fundo-roxo-escuro.svg'
import { Card } from './Card'

/** O lugar de uma lista ainda vazia: a vaquinha, uma frase, um apoio e como começar. */
export function EmptyState({ title, children, action }: { title: string; children: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-5 text-center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={darkHead} />
        <img src={head} alt="" className="w-30" />
      </picture>
      <div className="flex flex-col gap-2">
        <p className="font-display text-phrase font-bold text-balance text-accent">{title}</p>
        <p className="text-ink-2">{children}</p>
      </div>
      {action}
    </Card>
  )
}
