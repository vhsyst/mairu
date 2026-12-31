import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { CardDetails, DeckDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { pausePlayback, replayAudio } from '../../components/audio-playback'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { Dialog } from '../../components/Dialog'
import { EmptyState } from '../../components/EmptyState'
import { IconButton } from '../../components/IconButton'
import { AddIcon, BackIcon, DeleteIcon, EditIcon, ShowMoreIcon, StoriesIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { ListFilters } from '../../components/ListFilters'
import { LinkPill } from '../../components/LinkPill'
import { MarkdownText } from '../../components/MarkdownText'
import { MoreMenu } from '../../components/MoreMenu'
import { useShortcuts } from '../../components/shortcuts'
import { useFilter } from '../../components/use-filter'
import { CardForm } from './CardForm'
import { CardItem } from './CardItem'
import { DeckForm } from './DeckForm'
import { filterCards } from './filter-decks'
import { MoveCardDialog } from './MoveCardDialog'
import { MovedNotice } from './MovedNotice'
import { useVaultData } from '../vaults/use-vault-data'

/** Um deck com milhares de cards travaria a tela se todos fossem desenhados de uma vez. */
const PAGE = 100

type Action =
  | { type: 'edit-deck'; deck: DeckDetails }
  | { type: 'delete-deck' }
  | { type: 'create-card' }
  | { type: 'edit-card' | 'move-card' | 'delete-card'; card: CardDetails }

/** Todos os cards do deck, frente e verso (RF-25). */
export function DeckScreen({
  id,
  initialCardId = null,
  onClose,
  onOpenStory,
}: {
  id: string
  /** Um card achado na busca, para a lista já começar com ele. */
  initialCardId?: string | null
  onClose: () => void
  onOpenStory: (id: string) => void
}) {
  const t = useTexts()
  const load = useCallback(() => window.mairu.decks.show(id), [id])
  const result = useVaultData(load)
  const deck = result.status === 'ready' ? result.data : null
  const [action, setAction] = useState<Action | null>(null)
  const [moved, setMoved] = useState<{ card: CardDetails; deckName: string } | null>(null)
  const [search, setSearch] = useState('')
  const newCardRef = useRef<HTMLButtonElement>(null)
  const stop = () => setAction(null)
  /** O card em que está o foco, também dentro dele, como em um botão. */
  const selected = () => document.activeElement?.closest<HTMLElement>('[data-card]') ?? null

  useShortcuts({
    replay: () => replayAudio(selected()?.querySelector('audio')),
    edit: () => {
      const card = deck?.cards.find((card) => card.id === selected()?.dataset['card'])
      if (card) setAction({ type: 'edit-card', card })
    },
  })

  // O diálogo cobre a tela, e o botão de pausar ficaria fora de alcance.
  useEffect(() => {
    if (action) pausePlayback()
  }, [action])

  return (
    <>
      <header className="flex flex-col gap-3 pb-2">
        <div className="flex flex-wrap items-center gap-3">
          <IconButton icon={BackIcon} label={t.decks.back} onClick={onClose} />
          {deck && (
            <>
              <h1 className="min-w-0 flex-1 basis-48 break-words">{deck.name}</h1>
              <div className="flex items-center gap-3">
                <Button
                  ref={newCardRef}
                  variant="primary"
                  icon={AddIcon}
                  onClick={() => setAction({ type: 'create-card' })}
                >
                  {t.cards.new}
                </Button>
                <MoreMenu
                  label={t.decks.more}
                  actions={[
                    { name: t.decks.edit, icon: EditIcon, onSelect: () => setAction({ type: 'edit-deck', deck }) },
                    { name: t.decks.delete, icon: DeleteIcon, onSelect: () => setAction({ type: 'delete-deck' }) },
                  ]}
                />
              </div>
            </>
          )}
        </div>
        {deck?.description && <MarkdownText>{deck.description}</MarkdownText>}
        {deck && deck.stories.length > 0 && (
          <ul aria-label={t.decks.stories} className="flex flex-wrap gap-3">
            {deck.stories.map(({ id, title }) => (
              <li key={id} className="flex max-w-full min-w-0">
                <LinkPill icon={StoriesIcon} name={title} onOpen={() => onOpenStory(id)} />
              </li>
            ))}
          </ul>
        )}
      </header>
      {result.status === 'failed' && <AlertMessage>{t.decks.loadError}</AlertMessage>}
      {result.status === 'ready' && !deck && <AlertMessage>{t.decks.missing}</AlertMessage>}
      {deck && <CardList cards={deck.cards} initialCardId={initialCardId} search={search} onSearch={setSearch} onAction={setAction} />}

      {moved && (
        <MovedNotice
          key={moved.card.id}
          card={moved.card}
          from={id}
          deckName={moved.deckName}
          onClose={() => {
            flushSync(() => setMoved(null))
            newCardRef.current?.focus({ preventScroll: true })
          }}
        />
      )}

      {/* Fora do bloco acima: se o deck sumir por fora, um texto ainda não salvo continua na tela. */}
      {action?.type === 'edit-deck' && (
        <Dialog labelledBy="deck-form-title" onClose={stop}>
          <DeckForm deck={action.deck} onSaved={stop} onCancel={stop} />
        </Dialog>
      )}
      {(action?.type === 'create-card' || action?.type === 'edit-card') && (
        <Dialog labelledBy="card-form-title" onClose={stop}>
          <CardForm
            deckId={id}
            card={action.type === 'edit-card' ? action.card : null}
            // O filtro poderia esconder o card novo.
            onCreated={() => setSearch('')}
            onClose={stop}
          />
        </Dialog>
      )}
      {action?.type === 'move-card' && (
        <MoveCardDialog
          card={action.card}
          deckId={id}
          onMoved={(deck) => {
            // O aviso leva o foco, e com o diálogo ainda aberto ele não o aceitaria.
            flushSync(stop)
            setMoved({ card: action.card, deckName: deck.name })
          }}
          onCancel={stop}
        />
      )}
      {action?.type === 'delete-card' && (
        <DeleteConfirmation
          title={t.cards.deleteTitle}
          description={t.common.movedToTrash}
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
          title={t.decks.deleteTitle(deck.name)}
          description={t.decks.deleteDescription(deck.cards.length)}
          onConfirm={() => window.mairu.decks.delete(id, deck.cards.length)}
          onDeleted={onClose}
          onCancel={stop}
        />
      )}
    </>
  )
}

function CardList({
  cards,
  initialCardId,
  search,
  onSearch,
  onAction,
}: {
  cards: CardDetails[]
  initialCardId: string | null
  search: string
  onSearch: (search: string) => void
  onAction: (action: Action) => void
}) {
  const t = useTexts()
  const { applied, entering, change } = useFilter(search, onSearch)
  const found = useMemo(() => filterCards(cards, applied), [cards, applied])
  const [limit, setLimit] = useState(() => {
    const position = cards.findIndex(({ id }) => id === initialCardId)
    return Math.max(1, Math.ceil((position + 1) / PAGE)) * PAGE
  })
  const editCard = useCallback((card: CardDetails) => onAction({ type: 'edit-card', card }), [onAction])
  const moveCard = useCallback((card: CardDetails) => onAction({ type: 'move-card', card }), [onAction])
  const deleteCard = useCallback((card: CardDetails) => onAction({ type: 'delete-card', card }), [onAction])

  if (cards.length === 0) return (
      <EmptyState title={t.cards.empty}>{t.cards.emptyDescription}</EmptyState>
    )
  return (
    <>
      <ListFilters
        label={t.cards.search}
        search={search}
        onSearch={change}
        active={search.trim() !== ''}
        onClear={() => change('')}
        found={found.length}
        total={t.cards.count(cards.length)}
      />
      {found.length > 0 && (
        <Card className={entering ? 'animate-rise' : ''}>
          <ol aria-label={t.cards.list} className="-m-3 flex flex-col gap-2 sm:-mx-4">
            {found.slice(0, limit).map(({ card, position }) => (
              <CardItem
                key={card.id}
                card={card}
                position={position}
                onEdit={editCard}
                onMove={moveCard}
                onDelete={deleteCard}
              />
            ))}
          </ol>
        </Card>
      )}
      {found.length > limit && (
        <div className="text-center">
          <Button icon={ShowMoreIcon} onClick={() => setLimit(limit + PAGE)}>
            {t.common.showMore(t.cards.count(found.length - limit))}
          </Button>
        </div>
      )}
    </>
  )
}
