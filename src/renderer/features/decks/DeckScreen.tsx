import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { CardDetails, DeckDetails } from '../../../shared/ipc'
import { pausePlayback } from '../../components/audio-playback'
import { Button } from '../../components/Button'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { Dialog } from '../../components/Dialog'
import { MarkdownText } from '../../components/MarkdownText'
import { CardForm } from './CardForm'
import { CardItem } from './CardItem'
import { DeckForm } from './DeckForm'
import { countCards, LOAD_ERROR } from './messages'
import { useVaultData } from '../vaults/use-vault-data'

/** Um deck com milhares de cards travaria a tela se todos fossem desenhados de uma vez. */
const PAGE = 100

type Action =
  | { type: 'edit-deck'; deck: DeckDetails }
  | { type: 'delete-deck' }
  | { type: 'create-card' }
  | { type: 'edit-card' | 'delete-card'; card: CardDetails }

/** Todos os cards do deck, frente e verso (RF-25). */
export function DeckScreen({ id, onClose }: { id: string; onClose: () => void }) {
  const load = useCallback(() => window.mairu.decks.show(id), [id])
  const result = useVaultData(load)
  const deck = result.status === 'ready' ? result.data : null
  const [action, setAction] = useState<Action | null>(null)
  const newCardRef = useRef<HTMLButtonElement>(null)
  const stop = () => setAction(null)

  // O diálogo cobre a tela, e o botão de pausar ficaria fora de alcance.
  useEffect(() => {
    if (action) pausePlayback()
  }, [action])

  return (
    <>
      <div>
        <Button onClick={onClose}>← Decks</Button>
      </div>
      {result.status === 'failed' && <p role="alert">{LOAD_ERROR}</p>}
      {result.status === 'ready' && !deck && <p role="alert">Este deck não existe mais neste vault.</p>}
      {deck && (
        <>
          <header className="flex flex-col gap-3">
            <h1 className="text-2xl font-semibold break-words">{deck.name}</h1>
            {deck.description && <MarkdownText>{deck.description}</MarkdownText>}
            <p className="text-stone-600">{countCards(deck.cards.length)}</p>
            <div className="flex flex-wrap gap-2">
              <Button ref={newCardRef} variant="primary" onClick={() => setAction({ type: 'create-card' })}>
                Novo card
              </Button>
              <Button onClick={() => setAction({ type: 'edit-deck', deck })}>Editar deck</Button>
              <Button onClick={() => setAction({ type: 'delete-deck' })}>Excluir deck</Button>
            </div>
          </header>
          <CardList cards={deck.cards} onAction={setAction} />
        </>
      )}

      {/* Fora do bloco acima: se o deck sumir por fora, um texto ainda não salvo continua na tela. */}
      {action?.type === 'edit-deck' && (
        <Dialog labelledBy="deck-form-title" onClose={stop}>
          <DeckForm deck={action.deck} onSaved={stop} onCancel={stop} />
        </Dialog>
      )}
      {(action?.type === 'create-card' || action?.type === 'edit-card') && (
        <Dialog labelledBy="card-form-title" onClose={stop}>
          <CardForm deckId={id} card={action.type === 'edit-card' ? action.card : null} onClose={stop} />
        </Dialog>
      )}
      {action?.type === 'delete-card' && (
        <DeleteConfirmation
          title="Excluir este card?"
          description="Ele vai para a lixeira do sistema."
          onConfirm={() => window.mairu.cards.delete(action.card.id, action.card.revision)}
          onDeleted={() => {
            // Com o diálogo ainda aberto, o botão não aceitaria o foco.
            flushSync(stop)
            // O botão que tinha o foco sai da tela com o card.
            newCardRef.current?.focus()
          }}
          onCancel={stop}
        />
      )}
      {action?.type === 'delete-deck' && deck && (
        <DeleteConfirmation
          title={`Excluir “${deck.name}”?`}
          description={describeDeckDeletion(deck.cards.length)}
          onConfirm={() => window.mairu.decks.delete(id, deck.cards.length)}
          onDeleted={onClose}
          onCancel={stop}
        />
      )}
    </>
  )
}

function CardList({ cards, onAction }: { cards: CardDetails[]; onAction: (action: Action) => void }) {
  const [limit, setLimit] = useState(PAGE)
  const editCard = useCallback((card: CardDetails) => onAction({ type: 'edit-card', card }), [onAction])
  const deleteCard = useCallback((card: CardDetails) => onAction({ type: 'delete-card', card }), [onAction])

  if (cards.length === 0) return <p className="text-stone-600">Este deck ainda não tem cards.</p>
  return (
    <>
      <ol aria-label="Cards" className="flex flex-col gap-3">
        {cards.slice(0, limit).map((card, index) => (
          <CardItem key={card.id} card={card} position={index + 1} onEdit={editCard} onDelete={deleteCard} />
        ))}
      </ol>
      {cards.length > limit && (
        <div>
          <Button onClick={() => setLimit(limit + PAGE)}>Mostrar mais ({countCards(cards.length - limit)})</Button>
        </div>
      )}
    </>
  )
}

function describeDeckDeletion(cards: number): string {
  if (cards === 0) return 'O deck está vazio e vai para a lixeira do sistema.'
  if (cards === 1) return 'O deck e 1 card vão para a lixeira do sistema.'
  return `O deck e ${countCards(cards)} vão para a lixeira do sistema.`
}
