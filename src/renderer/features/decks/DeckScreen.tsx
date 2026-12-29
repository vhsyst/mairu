import { ArrowLeft, BookOpen, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { CardDetails, DeckDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { pausePlayback } from '../../components/audio-playback'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { Dialog } from '../../components/Dialog'
import { EmptyState } from '../../components/EmptyState'
import { IconButton } from '../../components/IconButton'
import { LinkPill } from '../../components/LinkPill'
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
export function DeckScreen({
  id,
  onClose,
  onOpenStory,
}: {
  id: string
  onClose: () => void
  onOpenStory: (id: string) => void
}) {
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
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <IconButton icon={ArrowLeft} label="Voltar para os decks" onClick={onClose} />
          {deck && (
            <>
              <h1 className="min-w-0 flex-1 basis-48 break-words">{deck.name}</h1>
              <div className="flex items-center gap-3">
                <Button
                  ref={newCardRef}
                  variant="primary"
                  icon={Plus}
                  onClick={() => setAction({ type: 'create-card' })}
                >
                  Novo card
                </Button>
                <IconButton icon={Pencil} label="Editar deck" onClick={() => setAction({ type: 'edit-deck', deck })} />
                <IconButton icon={Trash2} label="Excluir deck" onClick={() => setAction({ type: 'delete-deck' })} />
              </div>
            </>
          )}
        </div>
        {deck?.description && <MarkdownText>{deck.description}</MarkdownText>}
        {deck && deck.stories.length > 0 && (
          <ul aria-label="Histórias do deck" className="flex flex-wrap gap-3">
            {deck.stories.map(({ id, title }) => (
              <li key={id} className="flex max-w-full min-w-0">
                <LinkPill icon={BookOpen} name={title} onOpen={() => onOpenStory(id)} />
              </li>
            ))}
          </ul>
        )}
        {deck && deck.cards.length > 0 && <p className="text-ink-2">{countCards(deck.cards.length)}</p>}
      </header>
      {result.status === 'failed' && <AlertMessage>{LOAD_ERROR}</AlertMessage>}
      {result.status === 'ready' && !deck && <AlertMessage>Este deck não existe mais neste vault.</AlertMessage>}
      {deck && <CardList cards={deck.cards} onAction={setAction} />}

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

  if (cards.length === 0) return (
      <EmptyState title="Este deck ainda não tem cards">Crie o primeiro em “Novo card”.</EmptyState>
    )
  return (
    <>
      <Card className="animate-rise">
        <ol aria-label="Cards" className="-m-3 flex flex-col gap-2">
          {cards.slice(0, limit).map((card, index) => (
            <CardItem key={card.id} card={card} position={index + 1} onEdit={editCard} onDelete={deleteCard} />
          ))}
        </ol>
      </Card>
      {cards.length > limit && (
        <div className="text-center">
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
