import { useEffect, useState } from 'react'
import { AlertMessage } from './components/AlertMessage'
import { UnsavedChangesDialog } from './components/UnsavedChangesDialog'
import { HighlightTestPage } from './features/highlight-test/HighlightTestPage'
import { HomeScreen } from './features/vaults/HomeScreen'
import { describeProgress } from './features/vaults/messages'
import { VaultProblemNotice } from './features/vaults/VaultProblemNotice'
import { VaultSwitcher } from './features/vaults/VaultSwitcher'
import { followVaults, useVaults } from './features/vaults/vaults-store'
import { VaultScreens } from './VaultScreens'

export function App() {
  const { state, failed } = useVaults()
  const [highlightTest, setHighlightTest] = useState(false)

  useEffect(followVaults, [])
  useEffect(() => {
    let active = true
    void window.mairu.highlightTest.isEnabled().then((enabled) => active && setHighlightTest(enabled))
    return () => {
      active = false
    }
  }, [])

  if (highlightTest) return <HighlightTestPage />
  if (failed) return (
      <main className="p-6">
        <AlertMessage>Não foi possível ler os dados do app. Feche-o e abra de novo.</AlertMessage>
      </main>
    )
  if (!state) return null

  const { current, opening, problem, progress, recent } = state
  if (opening) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6">
        <h1 className="text-center break-words">Abrindo “{opening.name}”</h1>
        <p role="status" className="text-ink-2 tabular-nums">
          {describeProgress(progress)}
        </p>
      </main>
    )
  }
  if (!current) return <HomeScreen state={state} />

  return (
    <>
      <VaultScreens
        key={current.path}
        switcher={<VaultSwitcher current={current} recent={recent} />}
      >
        {problem && <VaultProblemNotice problem={problem} />}
      </VaultScreens>
      <UnsavedChangesDialog />
      <p
        role="status"
        className="fixed top-5 right-5 z-10 rounded-full text-caption font-semibold tabular-nums not-empty:bg-soft not-empty:px-4 not-empty:py-2"
      >
        {progress && describeProgress(progress)}
      </p>
    </>
  )
}
