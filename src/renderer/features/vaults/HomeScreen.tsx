import { FolderOpen, Plus } from 'lucide-react'
import { useState } from 'react'
import type { VaultsState } from '../../../shared/ipc'
import logo from '../../assets/mairu-logo-fundo-claro.svg'
import mascot from '../../assets/mairu-mascote-animada.svg'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CreateVaultForm } from './CreateVaultForm'
import { RecentVaultList } from './RecentVaultList'
import { VaultProblemNotice } from './VaultProblemNotice'

/** Só aparece sem vault aberto. */
export function HomeScreen({ state }: { state: VaultsState }) {
  const [creating, setCreating] = useState(false)

  return (
    <main className="mx-auto grid min-h-screen max-w-280 content-center gap-5 p-4 sm:p-5 lg:grid-cols-2">
      <Card
        tone="inverse"
        spots="corners"
        className="animate-rise grid place-items-center max-lg:py-3 lg:min-h-140"
      >
        <img src={mascot} alt="" className="h-44 lg:h-96" />
      </Card>
      <Card className="animate-rise flex flex-col justify-center gap-7 [--order:1]">
        <header className="flex flex-col gap-4">
          <h1>
            <img src={logo} alt="Mairú" className="w-50 sm:w-64" />
          </h1>
          <p className="text-ink-2">Cada idioma fica em um vault, uma pasta no seu computador.</p>
        </header>
        {state.problem && <VaultProblemNotice problem={state.problem} />}
        {creating ? (
          <CreateVaultForm onCancel={() => setCreating(false)} />
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
                Criar vault
              </Button>
              <Button icon={FolderOpen} onClick={() => window.mairu.vaults.openFolder()}>
                Abrir pasta
              </Button>
            </div>
            {state.recent.length > 0 && (
              <section aria-labelledby="recent-vaults-title" className="flex flex-col gap-2">
                <h2 id="recent-vaults-title">Recentes</h2>
                <div className="-mx-4">
                  <RecentVaultList vaults={state.recent} />
                </div>
              </section>
            )}
          </>
        )}
      </Card>
    </main>
  )
}
