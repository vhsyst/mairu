import { useEffect, useState } from 'react'
import { AudioTestPage } from './features/audio-test/AudioTestPage'
import { HighlightTestPage } from './features/highlight-test/HighlightTestPage'
import { HomeScreen } from './features/vaults/HomeScreen'
import { describeProgress } from './features/vaults/messages'
import { VaultProblemNotice } from './features/vaults/VaultProblemNotice'
import { VaultSwitcher } from './features/vaults/VaultSwitcher'
import { followVaults, useVaults } from './features/vaults/vaults-store'

export function App() {
  const { state, failed } = useVaults()
  const [testAudioUrl, setTestAudioUrl] = useState<string | null>(null)
  const [highlightTest, setHighlightTest] = useState(false)

  useEffect(followVaults, [])
  useEffect(() => {
    let active = true
    void window.mairu.audioTest.getUrl().then((url) => active && setTestAudioUrl(url))
    void window.mairu.highlightTest.isEnabled().then((enabled) => active && setHighlightTest(enabled))
    return () => {
      active = false
    }
  }, [])

  if (highlightTest) return <HighlightTestPage />
  if (testAudioUrl) return <AudioTestPage url={testAudioUrl} />
  if (failed) return <p role="alert" className="p-6">Não foi possível ler os dados do app. Feche-o e abra de novo.</p>
  if (!state) return null

  const { current, opening, problem, progress, recent } = state
  if (opening) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6">
        <h1 className="text-2xl font-semibold">Abrindo “{opening.name}”</h1>
        <p role="status" className="text-stone-600">
          {describeProgress(progress)}
        </p>
      </main>
    )
  }
  if (!current) return <HomeScreen state={state} />

  return (
    <>
      <header className="flex items-center gap-4 border-b border-stone-300 px-4 py-2">
        <VaultSwitcher key={current.path} current={current} recent={recent} />
        <p role="status" className="ml-auto text-sm text-stone-600">
          {progress && describeProgress(progress)}
        </p>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
        {problem && <VaultProblemNotice problem={problem} />}
        <h1 className="text-2xl font-semibold">{current.name}</h1>
        <p className="text-stone-600">O painel com as revisões do dia aparecerá aqui.</p>
      </main>
    </>
  )
}
