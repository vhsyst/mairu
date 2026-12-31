import { useState } from 'react'
import type { VaultsState } from '../../../shared/ipc'
import logo from '../../assets/mairu-logo-vertical-fundo-escuro.svg'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { AddIcon, OpenFolderIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { CreateVaultForm } from './CreateVaultForm'
import { RecentVaultList } from './RecentVaultList'
import { VaultProblemNotice } from './VaultProblemNotice'

/** Só aparece sem vault aberto. */
export function HomeScreen({ state }: { state: VaultsState }) {
  const t = useTexts()
  const [creating, setCreating] = useState(false)

  return (
    <main className="mx-auto grid min-h-screen max-w-280 content-center gap-5 p-4 sm:grid-cols-2 sm:p-5">
      <Card
        tone="inverse"
        spots="corners"
        className="animate-rise grid place-items-center sm:min-h-130"
      >
        <img src={logo} alt="Mairú" className="w-52.5 sm:w-[86%] sm:max-w-85" />
      </Card>
      <Card className="animate-rise flex flex-col justify-center gap-7 [--order:1]">
        <header className="flex flex-col gap-2">
          <h1>{t.vaults.welcome}</h1>
          <p className="text-ink-2">{t.vaults.welcomeDescription}</p>
        </header>
        {state.problem && <VaultProblemNotice problem={state.problem} />}
        {creating ? (
          <CreateVaultForm onCancel={() => setCreating(false)} />
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" icon={AddIcon} onClick={() => setCreating(true)}>
                {t.vaults.create}
              </Button>
              <Button icon={OpenFolderIcon} onClick={() => window.mairu.vaults.openFolder()}>
                {t.vaults.openFolder}
              </Button>
            </div>
            {state.recent.length > 0 && (
              <section aria-labelledby="recent-vaults-title" className="flex flex-col gap-2">
                <h2 id="recent-vaults-title">{t.vaults.recent}</h2>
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
