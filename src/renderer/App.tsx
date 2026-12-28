import { useEffect, useState } from 'react'
import { AudioTestPage } from './features/audio-test/AudioTestPage'

export function App() {
  const [status, setStatus] = useState('Verificando o banco local…')
  const [testAudioUrl, setTestAudioUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    window.mairu.system.getSqliteVersion().then(
      (version) => active && setStatus(`Banco local pronto: SQLite ${version}`),
      () => active && setStatus('Não foi possível abrir o banco local.'),
    )
    void window.mairu.audioTest.getUrl().then((url) => active && setTestAudioUrl(url))
    return () => {
      active = false
    }
  }, [])

  if (testAudioUrl) return <AudioTestPage url={testAudioUrl} />

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-stone-50 p-6 text-stone-900">
      <h1 className="text-4xl font-semibold">Mairú</h1>
      <p role="status" className="text-stone-600">
        {status}
      </p>
    </main>
  )
}
