import { useEffect, useRef } from 'react'
import type { ReviewDeck, ReviewState } from '../../../shared/ipc'
import head from '../../assets/mairu-cabeca-fundo-escuro.svg'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'

/** O outro deck pode ter cards: os pulados agora ou os de hoje. `done` conta só esta sessão. */
export function SessionEnd({
  deck,
  done,
  remaining,
  onStart,
  onClose,
}: {
  deck: ReviewDeck
  done: number
  remaining: ReviewState['remaining']
  onStart: (deck: ReviewDeck) => void
  onClose: () => void
}) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => titleRef.current?.focus(), [])
  const other = deck === 'today' ? 'again' : 'today'
  const pending = remaining[other]

  return (
    <Card tone="inverse" spots="corners" className="animate-bloom flex flex-col items-center gap-7 text-center">
      <img src={head} alt="" className="w-3/5 max-w-65" />
      <div className="flex flex-col gap-2">
        <h2
          ref={titleRef}
          tabIndex={-1}
          className="font-display text-phrase font-bold tracking-normal text-balance outline-none"
        >
          {/* Um deck aberto já sem cards não teve revisão. */}
          {done > 0 ? 'Revisão concluída' : 'Nenhum card falta neste deck'}
        </h2>
        <p className="text-on-inverse-2">{describeEnd(other, pending)}</p>
      </div>
      {done + pending > 0 && (
        <dl className="flex flex-wrap justify-center gap-3">
          {done > 0 && <Total value={done} label={done === 1 ? 'card revisado' : 'cards revisados'} />}
          {pending > 0 && <Total value={pending} label={other === 'again' ? 'para rever hoje' : 'no deck do dia'} />}
        </dl>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {pending > 0 && (
          <Button variant="inverse" onClick={() => onStart(other)}>
            {other === 'today' ? 'Revisar agora' : pending === 1 ? 'Rever o pulado' : `Rever os ${pending} pulados`}
          </Button>
        )}
        <Button variant="inverse-secondary" onClick={onClose}>
          Voltar ao início
        </Button>
      </div>
    </Card>
  )
}

function describeEnd(other: ReviewDeck, pending: number): string {
  if (pending === 0) return 'Você terminou a revisão de hoje.'
  return other === 'again' ? 'Você respondeu todos os cards de hoje.' : 'Ainda há cards no deck do dia.'
}

function Total({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex min-w-33 flex-col-reverse gap-1 rounded-tile bg-inverse-2 px-6 py-4">
      <dt className="text-caption text-on-inverse-2">{label}</dt>
      <dd className="text-stat tabular-nums">{value.toLocaleString('pt-BR')}</dd>
    </div>
  )
}
