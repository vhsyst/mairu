import { useState } from 'react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { DeckForm } from './DeckForm'
import { DeckScreen } from './DeckScreen'
import { countCards, LOAD_ERROR } from './messages'
import { useVaultData } from '../vaults/use-vault-data'

const loadDecks = () => window.mairu.decks.list()

/** A lista de decks ou o deck aberto. */
export function DecksScreen({ onClose }: { onClose: () => void }) {
  const [openDeckId, setOpenDeckId] = useState<string | null>(null)
  if (openDeckId !== null)
    return <DeckScreen key={openDeckId} id={openDeckId} onClose={() => setOpenDeckId(null)} />
  return (
    <>
      <div>
        <Button onClick={onClose}>← Painel</Button>
      </div>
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
        <h1 id="decks-title" className="text-2xl font-semibold">
          Decks
        </h1>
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
