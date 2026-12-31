import { type ReactNode, useState } from 'react'
import type { ReviewDeck } from '../shared/ipc'
import { DecksIcon, HomeIcon, ListeningIcon, ReviewIcon, SettingsIcon, StoriesIcon } from './components/icons'
import { useTexts } from './components/language-store'
import { Navigation } from './components/Navigation'
import { leaveScreen } from './components/unsaved-changes'
import { DashboardScreen } from './features/dashboard/DashboardScreen'
import { DecksScreen } from './features/decks/DecksScreen'
import { ALL_DECKS } from './features/decks/filter-decks'
import { ListeningScreen } from './features/listening/ListeningScreen'
import { ReviewScreen } from './features/review/ReviewScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'
import { ALL_STORIES } from './features/stories/filter-stories'
import { StoriesScreen, type StoriesView } from './features/stories/StoriesScreen'

type Screen =
  | { type: 'dashboard' | 'listening' }
  | { type: 'settings'; showProblems?: boolean }
  | { type: 'stories'; view?: StoriesView }
  | { type: 'decks'; deckId?: string }
  | { type: 'review'; deck: ReviewDeck }

/** A navegação e a tela aberta. Use o caminho do vault como `key`. `children` são os avisos do vault. */
export function VaultScreens({ switcher, children }: { switcher: ReactNode; children: ReactNode }) {
  const t = useTexts()
  // `visit` faz a navegação recomeçar a tela, como voltar de um deck para a lista.
  const [{ screen, visit }, setOpened] = useState<{ screen: Screen; visit: number }>({
    screen: { type: 'dashboard' },
    visit: 0,
  })
  // Aqui, e não nas listas: os filtros valem até trocar de vault, mesmo passando por outra tela.
  const [storiesFilter, setStoriesFilter] = useState(ALL_STORIES)
  const [decksFilter, setDecksFilter] = useState(ALL_DECKS)
  const open = (next: Screen) =>
    leaveScreen(() => setOpened(({ visit }) => ({ screen: next, visit: visit + 1 })))
  const openDashboard = () => open({ type: 'dashboard' })
  const openStory = (id: string) => open({ type: 'stories', view: { type: 'story', id } })
  const openDeck = (deckId: string) => open({ type: 'decks', deckId })
  const startReview = (deck: ReviewDeck) => open({ type: 'review', deck })

  return (
    // 1500 px: o conteúdo com 1152, a lateral com 280 e os espaços.
    <div className="mx-auto max-w-375 p-4 pb-26 sm:grid sm:grid-cols-[5rem_minmax(0,1fr)] sm:items-start sm:gap-5 sm:p-5 lg:grid-cols-[clamp(14.5rem,20vw,17.5rem)_minmax(0,1fr)]">
      <Navigation
        items={[
          { name: t.navigation.home, icon: HomeIcon, active: screen.type === 'dashboard', onOpen: openDashboard },
          {
            name: t.navigation.review,
            icon: ReviewIcon,
            active: screen.type === 'review',
            // Recomeçar perderia o progresso e o desfazer da sessão aberta.
            onOpen: () => screen.type !== 'review' && startReview('today'),
          },
          {
            name: t.navigation.stories,
            icon: StoriesIcon,
            active: screen.type === 'stories',
            onOpen: () => open({ type: 'stories' }),
          },
          { name: t.navigation.decks, icon: DecksIcon, active: screen.type === 'decks', onOpen: () => open({ type: 'decks' }) },
          {
            name: t.navigation.listening,
            icon: ListeningIcon,
            active: screen.type === 'listening',
            onOpen: () => open({ type: 'listening' }),
          },
        ]}
        footerItem={{
          name: t.navigation.settings,
          icon: SettingsIcon,
          active: screen.type === 'settings',
          onOpen: () => open({ type: 'settings' }),
        }}
      >
        {switcher}
      </Navigation>
      <main className="flex min-w-0 flex-col gap-5 sm:px-1 sm:pt-3 sm:pb-5">
        {children}
        {screen.type === 'dashboard' && (
          <DashboardScreen
            key={visit}
            onReview={startReview}
            onOpenListening={() => open({ type: 'listening' })}
            onOpenDecks={() => open({ type: 'decks' })}
            onOpenStory={openStory}
            onCreateStory={() => open({ type: 'stories', view: { type: 'editor', story: null } })}
            onOpenStories={() => {
              // O botão promete todas.
              setStoriesFilter(ALL_STORIES)
              open({ type: 'stories' })
            }}
            onOpenProblems={() => open({ type: 'settings', showProblems: true })}
          />
        )}
        {screen.type === 'review' && (
          <ReviewScreen key={visit} deck={screen.deck} onClose={openDashboard} onStart={startReview} />
        )}
        {screen.type === 'stories' && (
          <StoriesScreen
            key={visit}
            initialView={screen.view}
            filter={storiesFilter}
            onFilter={setStoriesFilter}
            onOpenDeck={openDeck}
          />
        )}
        {screen.type === 'settings' && <SettingsScreen showProblems={screen.showProblems} />}
        {screen.type === 'listening' && <ListeningScreen key={visit} />}
        {screen.type === 'decks' && (
          <DecksScreen
            key={visit}
            initialDeckId={screen.deckId}
            filter={decksFilter}
            onFilter={setDecksFilter}
            onOpenStory={openStory}
          />
        )}
      </main>
    </div>
  )
}
