import { useState } from 'react'
import type { ReviewDeck } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { DecksScreen } from '../decks/DecksScreen'
import { ListeningEntry } from '../listening/ListeningEntry'
import { ListeningScreen } from '../listening/ListeningScreen'
import { ReviewEntry } from '../review/ReviewEntry'
import { ReviewScreen } from '../review/ReviewScreen'

type OpenScreen = { type: 'review'; deck: ReviewDeck } | { type: 'listening' } | { type: 'decks' }

/** A tela inicial do vault e as telas que ela abre. */
export function DashboardScreen({ vaultName }: { vaultName: string }) {
  const [screen, setScreen] = useState<OpenScreen | null>(null)
  const close = () => setScreen(null)
  const startReview = (deck: ReviewDeck) => setScreen({ type: 'review', deck })

  if (screen?.type === 'review')
    return <ReviewScreen key={screen.deck} deck={screen.deck} onClose={close} onStart={startReview} />
  if (screen?.type === 'listening') return <ListeningScreen onClose={close} />
  if (screen?.type === 'decks') return <DecksScreen onClose={close} />
  return (
    <>
      <h1 className="text-2xl font-semibold break-words">{vaultName}</h1>
      <ReviewEntry onStart={startReview} />
      <StoryPlaceholder />
      <ListeningEntry onOpen={() => setScreen({ type: 'listening' })} />
      <section
        aria-labelledby="decks-entry-title"
        className="flex flex-wrap items-center justify-between gap-3 rounded border border-stone-300 bg-white p-4"
      >
        <div>
          <h2 id="decks-entry-title" className="text-xl font-semibold">
            Decks
          </h2>
          <p className="text-stone-600">Crie e edite seus decks e cards.</p>
        </div>
        <Button onClick={() => setScreen({ type: 'decks' })}>Ver decks</Button>
      </section>
    </>
  )
}

/** Guarda o lugar da história atual (RF-03), que chega na etapa 2. */
function StoryPlaceholder() {
  return (
    <section aria-labelledby="story-entry-title" className="rounded border border-dashed border-stone-300 p-4">
      <h2 id="story-entry-title" className="text-xl font-semibold">
        História atual
      </h2>
      <p className="text-stone-600">As histórias chegam na próxima etapa.</p>
    </section>
  )
}
