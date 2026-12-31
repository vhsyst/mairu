import { type CSSProperties, useState } from 'react'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { EmptyState } from '../../components/EmptyState'
import { AddIcon, DecksIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { DeckForm } from './DeckForm'
import { DeckScreen } from './DeckScreen'
import { useVaultData } from '../vaults/use-vault-data'

/** Do nono em diante, os decks entram juntos: esperar mais atrasaria a tela. */
const LAST_DELAYED = 7

const loadDecks = () => window.mairu.decks.list()

/** A lista de decks ou o deck aberto. */
export function DecksScreen({
  initialDeckId = null,
  onOpenStory,
}: {
  initialDeckId?: string | null
  onOpenStory: (id: string) => void
}) {
  const [openDeckId, setOpenDeckId] = useState(initialDeckId)
  if (openDeckId !== null)
    return (
      <DeckScreen
        key={openDeckId}
        id={openDeckId}
        onClose={() => setOpenDeckId(null)}
        onOpenStory={onOpenStory}
      />
    )
  return <DeckList onOpen={setOpenDeckId} />
}

function DeckList({ onOpen }: { onOpen: (id: string) => void }) {
  const t = useTexts()
  const decks = useVaultData(loadDecks)
  const [creating, setCreating] = useState(false)
  const newDeck = (
    <Button variant="primary" icon={AddIcon} onClick={() => setCreating(true)}>
      {t.decks.new}
    </Button>
  )

  return (
    <section aria-labelledby="decks-title" className="flex flex-col gap-7">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
        <h1 id="decks-title">{t.decks.title}</h1>
        {decks.status === 'ready' && decks.data.length > 0 && newDeck}
      </div>
      {decks.status === 'failed' && <AlertMessage>{t.decks.loadError}</AlertMessage>}
      {decks.status === 'ready' && decks.data.length === 0 && (
        <EmptyState title={t.decks.empty} action={newDeck}>
          {t.decks.emptyDescription}
        </EmptyState>
      )}
      {decks.status === 'ready' && decks.data.length > 0 && (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {decks.data.map(({ id, name, cards, stories }, index) => (
            <li
              key={id}
              style={{ '--order': Math.min(index, LAST_DELAYED) } as CSSProperties}
              className="animate-rise min-w-0"
            >
              <button
                type="button"
                onClick={() => onOpen(id)}
                className="group flex size-full min-h-44 flex-col items-start justify-between gap-5 rounded-card bg-surface p-5 text-left shadow-rest transition-[translate,box-shadow] duration-360 ease-smooth hover:-translate-y-1 hover:shadow-raised sm:p-7"
              >
                <span className="springy grid size-12 place-items-center rounded-control bg-soft group-hover:scale-108 group-hover:bg-accent group-hover:text-on-accent">
                  <DecksIcon size={24} weight="duotone" aria-hidden="true" />
                </span>
                <span className="flex max-w-full flex-col gap-1.5">
                  <span className="text-[1.375rem] leading-tight font-semibold tracking-tight break-words">{name}</span>
                  <span className="text-ink-2">
                    {stories > 0 ? `${t.cards.count(cards)} · ${t.stories.count(stories)}` : t.cards.count(cards)}
                  </span>
                </span>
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
