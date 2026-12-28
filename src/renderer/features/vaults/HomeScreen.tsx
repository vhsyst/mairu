import { useState } from 'react'
import type { VaultsState } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { CreateVaultForm } from './CreateVaultForm'
import { RecentVaultList } from './RecentVaultList'
import { VaultProblemNotice } from './VaultProblemNotice'

/** Só aparece sem vault aberto. */
export function HomeScreen({ state }: { state: VaultsState }) {
  const [creating, setCreating] = useState(false)

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 p-6">
      <header>
        <h1 className="text-4xl font-semibold">Mairú</h1>
        <p className="text-stone-600">Cada idioma fica em um vault, uma pasta no seu computador.</p>
      </header>
      {state.problem && <VaultProblemNotice problem={state.problem} />}
      {creating ? (
        <CreateVaultForm onCancel={() => setCreating(false)} />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setCreating(true)}>
              Criar vault
            </Button>
            <Button onClick={() => window.mairu.vaults.openFolder()}>Abrir pasta</Button>
          </div>
          {state.recent.length > 0 && (
            <section aria-labelledby="recent-vaults-title">
              <h2 id="recent-vaults-title" className="mb-2 text-xl font-semibold">
                Recentes
              </h2>
              <RecentVaultList vaults={state.recent} />
            </section>
          )}
        </>
      )}
    </main>
  )
}
