import { useState } from 'react'
import type { CardDetails, DeckSummary } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { describeBlockedMove } from '../../components/failure-messages'
import { DecksIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { matchesSearch } from '../../components/search-text'
import { TextField } from '../../components/TextField'
import { useVaultData } from '../vaults/use-vault-data'

const loadDecks = () => window.mairu.decks.list()

/** Até esta quantidade, a lista inteira já está à vista, e a busca só ocuparia espaço. */
const WITHOUT_SEARCH = 6

/** Os outros decks. Um clique já move o card. */
export function MoveCardDialog({
  card,
  deckId,
  onMoved,
  onCancel,
}: {
  card: CardDetails
  /** O deck em que o card está. */
  deckId: string
  onMoved: (deck: DeckSummary) => void
  onCancel: () => void
}) {
  const t = useTexts()
  const result = useVaultData(loadDecks)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [moving, setMoving] = useState(false)
  const decks = result.status === 'ready' ? result.data.filter(({ id }) => id !== deckId) : []
  const found = decks.filter(({ name }) => matchesSearch(name, search))

  async function move(deck: DeckSummary) {
    if (moving) return
    setMoving(true)
    setMessage('')
    try {
      const outcome = await window.mairu.cards.move(card.id, card.revision, deck.id)
      if (outcome.status === 'moved') return onMoved(deck)
      setMessage(describeBlockedMove(t, outcome))
    } catch {
      setMessage(t.files.moveError)
    }
    setMoving(false)
  }

  return (
    <Dialog labelledBy="move-card-title" onClose={onCancel}>
      <div className="flex flex-col gap-5">
        <h2 id="move-card-title">{t.cards.moveTitle}</h2>
        {result.status === 'failed' && <AlertMessage>{t.decks.loadError}</AlertMessage>}
        {result.status === 'ready' && decks.length === 0 && <p>{t.cards.noOtherDeck}</p>}
        {decks.length > WITHOUT_SEARCH && (
          <TextField
            label={t.cards.searchDeck}
            type="search"
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        )}
        {found.length > 0 && (
          <ul aria-label={t.decks.title} className="-mx-3 flex max-h-80 flex-col gap-1 overflow-y-auto px-1 py-1">
            {found.map((deck) => (
              <li key={deck.id}>
                <button
                  type="button"
                  onClick={() => void move(deck)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-tile px-2 py-2 text-left transition-colors duration-200 hover:bg-soft focus-visible:-outline-offset-2"
                >
                  <DecksIcon size={20} aria-hidden="true" className="shrink-0 text-ink-2" />
                  <span className="min-w-0 flex-1 font-semibold break-words">{deck.name}</span>
                  <span className="shrink-0 text-caption text-ink-2">{t.cards.count(deck.cards)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p role="status" className="break-words empty:hidden">
          {decks.length > 0 && found.length === 0 && t.cards.noDeckFound(search.trim())}
        </p>
        <AlertMessage>{message}</AlertMessage>
        <div>
          <Button onClick={onCancel}>{t.common.cancel}</Button>
        </div>
      </div>
    </Dialog>
  )
}
