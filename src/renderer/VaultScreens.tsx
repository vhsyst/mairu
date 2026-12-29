import { BookOpen, Headphones, House, Layers, WalletCards } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import type { ReviewDeck } from '../shared/ipc'
import { Navigation } from './components/Navigation'
import { leaveScreen } from './components/unsaved-changes'
import { DashboardScreen } from './features/dashboard/DashboardScreen'
import { DecksScreen } from './features/decks/DecksScreen'
import { ListeningScreen } from './features/listening/ListeningScreen'
import { ReviewScreen } from './features/review/ReviewScreen'
import { StoriesScreen } from './features/stories/StoriesScreen'

type Screen =
  | { type: 'dashboard' | 'stories' | 'decks' | 'listening' }
  | { type: 'review'; deck: ReviewDeck }

/** A navegação e a tela aberta. Use o caminho do vault como `key`. `children` são os avisos do vault. */
export function VaultScreens({ switcher, children }: { switcher: ReactNode; children: ReactNode }) {
  // `visit` faz a navegação recomeçar a tela, como voltar de um deck para a lista.
  const [{ screen, visit }, setOpened] = useState<{ screen: Screen; visit: number }>({
    screen: { type: 'dashboard' },
    visit: 0,
  })
  const open = (next: Screen) =>
    leaveScreen(() => setOpened(({ visit }) => ({ screen: next, visit: visit + 1 })))
  const openDashboard = () => open({ type: 'dashboard' })
  const startReview = (deck: ReviewDeck) => open({ type: 'review', deck })

  return (
    <div className="mx-auto max-w-360 p-4 pb-26 sm:grid sm:grid-cols-[5rem_minmax(0,1fr)] sm:items-start sm:gap-5 sm:p-5 lg:grid-cols-[14.5rem_minmax(0,1fr)]">
      <Navigation
        items={[
          { name: 'Início', icon: House, active: screen.type === 'dashboard', onOpen: openDashboard },
          {
            name: 'Revisar',
            icon: Layers,
            active: screen.type === 'review',
            // Recomeçar perderia o progresso e o desfazer da sessão aberta.
            onOpen: () => screen.type !== 'review' && startReview('today'),
          },
          {
            name: 'Histórias',
            icon: BookOpen,
            active: screen.type === 'stories',
            onOpen: () => open({ type: 'stories' }),
          },
          { name: 'Decks', icon: WalletCards, active: screen.type === 'decks', onOpen: () => open({ type: 'decks' }) },
          {
            name: 'MAR',
            icon: Headphones,
            active: screen.type === 'listening',
            onOpen: () => open({ type: 'listening' }),
          },
        ]}
      >
        {switcher}
      </Navigation>
      <main className="flex min-w-0 flex-col gap-7 sm:px-1 sm:pt-3 sm:pb-5">
        {children}
        {screen.type === 'dashboard' && (
          <DashboardScreen
            key={visit}
            onReview={startReview}
            onOpenListening={() => open({ type: 'listening' })}
            onOpenDecks={() => open({ type: 'decks' })}
          />
        )}
        {screen.type === 'review' && (
          <ReviewScreen key={visit} deck={screen.deck} onClose={openDashboard} onStart={startReview} />
        )}
        {screen.type === 'stories' && <StoriesScreen key={visit} />}
        {screen.type === 'listening' && <ListeningScreen key={visit} />}
        {screen.type === 'decks' && <DecksScreen key={visit} />}
      </main>
    </div>
  )
}
