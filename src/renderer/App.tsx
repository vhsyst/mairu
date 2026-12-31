import { useEffect } from 'react'
import { AlertMessage } from './components/AlertMessage'
import { ShortcutsDialog } from './components/ShortcutsDialog'
import { UnsavedChangesDialog } from './components/UnsavedChangesDialog'
import { followFileDrag } from './components/file-drag'
import { followLanguage, useLanguage, useTexts } from './components/language-store'
import { followTheme } from './features/settings/theme-store'
import { HomeScreen } from './features/vaults/HomeScreen'
import { describeProgress } from './features/vaults/messages'
import { VaultProblemNotice } from './features/vaults/VaultProblemNotice'
import { VaultSwitcher } from './features/vaults/VaultSwitcher'
import { followVaults, useVaults } from './features/vaults/vaults-store'
import { VaultScreens } from './VaultScreens'

export function App() {
  const t = useTexts()
  const languageReady = useLanguage((state) => state.ready)
  const { state, failed } = useVaults()

  useEffect(followVaults, [])
  useEffect(followTheme, [])
  useEffect(followLanguage, [])
  useEffect(followFileDrag, [])

  if (!languageReady) return null
  if (failed) return (
      <main className="p-6">
        <AlertMessage>{t.common.appDataError}</AlertMessage>
      </main>
    )
  if (!state) return null

  const { current, opening, problem, progress, recent } = state
  if (opening) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6">
        <h1 className="text-center break-words">{t.vaults.opening(opening.name)}</h1>
        <p role="status" className="text-ink-2 tabular-nums">
          {describeProgress(t, progress)}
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
      <ShortcutsDialog />
      <p
        role="status"
        className="fixed top-5 right-5 z-10 rounded-full text-caption font-semibold tabular-nums not-empty:bg-soft not-empty:px-4 not-empty:py-2"
      >
        {progress && describeProgress(t, progress)}
      </p>
    </>
  )
}
