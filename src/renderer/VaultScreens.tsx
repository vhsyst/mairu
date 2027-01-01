import { type ReactNode, useCallback, useRef, useState } from 'react'
import type { ReviewDeck, SearchResult } from '../shared/ipc'
import { DecksIcon, HomeIcon, ListeningIcon, ReviewIcon, SettingsIcon, StoriesIcon } from './components/icons'
import { useTexts } from './components/language-store'
import { Navigation } from './components/Navigation'
import { pausePlayback } from './components/audio-playback'
import { useShortcuts } from './components/shortcuts'
import { leaveScreen } from './components/unsaved-changes'
import { DashboardScreen } from './features/dashboard/DashboardScreen'
import { DecksScreen } from './features/decks/DecksScreen'
import { ALL_DECKS } from './features/decks/filter-decks'
import { ListeningScreen } from './features/listening/ListeningScreen'
import { ReviewScreen } from './features/review/ReviewScreen'
import { type FoundPlace, FoundText } from './features/search/FoundText'
import { SearchDialog } from './features/search/SearchDialog'
import { SettingsScreen } from './features/settings/SettingsScreen'
import { ALL_STORIES } from './features/stories/filter-stories'
import { StoriesScreen, type StoriesView } from './features/stories/StoriesScreen'

type Screen =
  | { type: 'dashboard' | 'listening' }
  | { type: 'settings'; showProblems?: boolean }
  | { type: 'stories'; view?: StoriesView }
  | { type: 'decks'; deckId?: string; cardId?: string }
  | { type: 'review'; deck: ReviewDeck }

/** A tela de um resultado da busca e onde o texto está nela. `null` se a própria tela o abre. */
function placeOf(result: SearchResult): { screen: Screen; selector: string | null } {
  switch (result.type) {
    case 'story':
      return {
        screen: { type: 'stories', view: { type: 'story', id: result.id } },
        selector: result.part === null ? 'main header h1' : `[data-part-text="${result.part}"]`,
      }
    case 'translation':
      return {
        screen: { type: 'stories', view: { type: 'story', id: result.id, translatedPart: result.part } },
        selector: `[data-part-translation="${result.part}"]`,
      }
    case 'card':
      return {
        screen: { type: 'decks', deckId: result.deckId, cardId: result.id },
        selector: `[data-card="${result.id}"] [role=group]`,
      }
    case 'deck':
      return { screen: { type: 'decks', deckId: result.id }, selector: 'main header:has(h1)' }
    case 'note':
      return {
        screen: { type: 'stories', view: { type: 'story', id: result.storyId, noteId: result.id } },
        // A nota de um grifo abre no popup dele.
        selector: result.sticky ? `[data-note="${result.id}"]` : null,
      }
  }
}

/** A navegação e a tela aberta. Use o caminho do vault como `key`. `children` são os avisos do vault. */
export function VaultScreens({ switcher, children }: { switcher: ReactNode; children: ReactNode }) {
  const t = useTexts()
  // `visit` faz a navegação recomeçar a tela, como voltar de um deck para a lista.
  const [{ screen, visit, found }, setOpened] = useState<{ screen: Screen; visit: number; found?: FoundPlace }>({
    screen: { type: 'dashboard' },
    visit: 0,
  })
  // Aqui, e não nas listas: os filtros valem até trocar de vault, mesmo passando por outra tela.
  const [storiesFilter, setStoriesFilter] = useState(ALL_STORIES)
  const [decksFilter, setDecksFilter] = useState(ALL_DECKS)
  const open = (next: Screen, found?: FoundPlace) =>
    leaveScreen(() => setOpened(({ visit }) => ({ screen: next, visit: visit + 1, ...(found && { found }) })))
  const openDashboard = () => open({ type: 'dashboard' })
  const openStory = (id: string) => open({ type: 'stories', view: { type: 'story', id } })
  const openDeck = (deckId: string) => open({ type: 'decks', deckId })
  const startReview = (deck: ReviewDeck) => open({ type: 'review', deck })

  /** Quem está aberta importa só ao abrir a busca: mudar aqui não redesenha a tela. */
  const openStoryRef = useRef<string | null>(null)
  const followStory = useCallback((id: string | null) => {
    openStoryRef.current = id
  }, [])
  const [searching, setSearching] = useState<{ openStoryId: string | null } | null>(null)
  useShortcuts({
    search: () => {
      // O diálogo cobre a tela, e o botão de pausar ficaria fora de alcance.
      pausePlayback()
      setSearching({ openStoryId: openStoryRef.current })
    },
  })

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
            onStoryChange={followStory}
          />
        )}
        {screen.type === 'settings' && <SettingsScreen showProblems={screen.showProblems} />}
        {screen.type === 'listening' && <ListeningScreen key={visit} />}
        {screen.type === 'decks' && (
          <DecksScreen
            key={visit}
            initialDeckId={screen.deckId}
            initialCardId={screen.cardId}
            filter={decksFilter}
            onFilter={setDecksFilter}
            onOpenStory={openStory}
          />
        )}
      </main>
      {found && <FoundText key={visit} {...found} />}
      {searching && (
        <SearchDialog
          openStoryId={searching.openStoryId}
          onOpen={(result, search) => {
            const { screen, selector } = placeOf(result)
            setSearching(null)
            open(screen, selector === null ? undefined : { selector, search })
          }}
          onClose={() => setSearching(null)}
        />
      )}
    </div>
  )
}
