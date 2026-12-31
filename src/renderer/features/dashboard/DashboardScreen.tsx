import { useState } from 'react'
import type { ReviewDeck } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { DecksIcon, ListeningIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { ListeningEntry } from '../listening/ListeningEntry'
import { loadListening } from '../listening/load-listening'
import { SessionForm } from '../listening/SessionForm'
import { ProblemsNotice } from '../problems/ProblemsNotice'
import { ReviewEntry } from '../review/ReviewEntry'
import { BackupAlert } from '../settings/BackupAlert'
import { ThemeAlert } from '../settings/ThemeAlert'
import { ThemeToggle } from '../settings/ThemeToggle'
import { OtherStories } from '../stories/OtherStories'
import { TodayStory } from '../stories/TodayStory'
import { useFocusCount } from '../vaults/use-focus-count'
import { useVaultData } from '../vaults/use-vault-data'

const loadStories = () => window.mairu.stories.today()

/** A tela inicial do vault. */
export function DashboardScreen({
  onReview,
  onOpenListening,
  onOpenDecks,
  onOpenStory,
  onCreateStory,
  onOpenStories,
  onOpenProblems,
}: {
  onReview: (deck: ReviewDeck) => void
  onOpenListening: () => void
  onOpenDecks: () => void
  onOpenStory: (id: string) => void
  onCreateStory: () => void
  onOpenStories: () => void
  onOpenProblems: () => void
}) {
  const t = useTexts()
  // Com o app aberto de um dia para o outro, uma releitura vence.
  const focusCount = useFocusCount()
  const stories = useVaultData(loadStories, focusCount)
  const today = stories.status === 'ready' ? stories.data : null
  const result = useVaultData(loadListening, focusCount)
  const listening = result.status === 'ready' ? result.data : null
  const [registering, setRegistering] = useState(false)

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 pb-2">
        <h1>{t.dashboard.title}</h1>
        {/* Sem sair do painel (RF-43, RNF-14). */}
        <div className="flex items-center gap-3">
          <Button variant="primary" icon={ListeningIcon} disabled={!listening} onClick={() => setRegistering(true)}>
            <span className="max-sm:sr-only">{t.listening.register}</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>
      <ThemeAlert />
      <BackupAlert />
      <ProblemsNotice onOpen={onOpenProblems} />
      <div className="grid gap-5 lg:grid-cols-12">
        <ReviewEntry onStart={onReview} />
        {stories.status === 'failed' ? (
          <div className="lg:col-span-5">
            <AlertMessage>{t.stories.loadError}</AlertMessage>
          </div>
        ) : (
          <TodayStory data={today} onOpen={onOpenStory} onCreate={onCreateStory} />
        )}
        {result.status === 'failed' ? (
          <div className="lg:col-span-full">
            <AlertMessage>{t.listening.loadError}</AlertMessage>
          </div>
        ) : (
          <ListeningEntry data={listening} onOpen={onOpenListening} />
        )}
        {today && today.others.length > 0 && (
          <OtherStories stories={today.others} onOpen={onOpenStory} onOpenAll={onOpenStories} />
        )}
        <Card
          aria-labelledby="decks-entry-title"
          className="animate-rise flex flex-wrap items-center justify-between gap-5 [--order:4] lg:col-span-full"
        >
          <div className="flex flex-col gap-1.5">
            <h2 id="decks-entry-title">{t.decks.title}</h2>
            <p className="text-ink-2">{t.dashboard.decksDescription}</p>
          </div>
          <Button icon={DecksIcon} onClick={onOpenDecks}>
            {t.dashboard.openDecks}
          </Button>
        </Card>
      </div>
      {registering && listening && (
        <SessionForm session={null} today={listening.summary.today} onClose={() => setRegistering(false)} />
      )}
    </>
  )
}
