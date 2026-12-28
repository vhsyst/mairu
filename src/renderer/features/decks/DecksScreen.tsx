import { useState } from 'react'
import type { ReviewDeck } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { DeckForm } from './DeckForm'
import { DeckScreen } from './DeckScreen'
import { countCards, LOAD_ERROR } from './messages'
import { ListeningEntry } from '../listening/ListeningEntry'
import { ListeningScreen } from '../listening/ListeningScreen'
import { ReviewEntry } from '../review/ReviewEntry'
import { ReviewScreen } from '../review/ReviewScreen'
import { useVaultData } from '../vaults/use-vault-data'

const loadDecks = () => window.mairu.decks.list()

/** A lista de decks, o deck aberto, a revisão ou as sessões de MAR. */
export function DecksScreen({ vaultName }: { vaultName: string }) {
  const [openDeckId, setOpenDeckId] = useState<string | null>(null)
  const [reviewDeck, setReviewDeck] = useState<ReviewDeck | null>(null)
  const [listeningOpen, setListeningOpen] = useState(false)
  if (listeningOpen) return <ListeningScreen onClose={() => setListeningOpen(false)} />
  if (reviewDeck !== null) {
    const close = () => setReviewDeck(null)
    return <ReviewScreen key={reviewDeck} deck={reviewDeck} onClose={close} onStart={setReviewDeck} />
  }
  if (openDeckId !== null)
    return <DeckScreen key={openDeckId} id={openDeckId} onClose={() => setOpenDeckId(null)} />
  return (
    <>
      <h1 className="text-2xl font-semibold break-words">{vaultName}</h1>
      <ReviewEntry onStart={setReviewDeck} />
      <ListeningEntry onOpen={() => setListeningOpen(true)} />
      <DeckList onOpen={setOpenDeckId} />
    </>
  )
}

function DeckList({ onOpen }: { onOpen: (id: string) => void }) {
  const decks = useVaultData(loadDecks)
  const [creating, setCreating] = useState(false)

  return (
    <section aria-labelledby="decks-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="decks-title" className="text-xl font-semibold">
          Decks
        </h2>
        <Button variant="primary" onClick={() => setCreating(true)}>
          Novo deck
        </Button>
      </div>
      {decks.status === 'failed' && <p role="alert">{LOAD_ERROR}</p>}
      {decks.status === 'ready' && decks.data.length === 0 && (
        <p className="text-stone-600">Nenhum deck ainda. Crie o primeiro para guardar seus cards.</p>
      )}
      {decks.status === 'ready' && decks.data.length > 0 && (
        <ul className="flex flex-col gap-2">
          {decks.data.map(({ id, name, cards }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => onOpen(id)}
                className="flex w-full items-baseline justify-between gap-4 rounded border border-stone-300 bg-white px-4 py-3 text-left hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-stone-900"
              >
                <span className="min-w-0 font-medium break-words">{name}</span>
                <span className="shrink-0 text-sm text-stone-600">{countCards(cards)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {creating && (
        <Dialog labelledBy="deck-form-title" onClose={() => setCreating(false)}>
          <DeckForm deck={null} onCancel={() => setCreating(false)} onSaved={onOpen} />
        </Dialog>
      )}
    </section>
  )
}
