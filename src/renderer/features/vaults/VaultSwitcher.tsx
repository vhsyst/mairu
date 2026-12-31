import { useRef, useState } from 'react'
import type { VaultSummary } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { AddIcon, OpenFolderIcon, SwitchIcon, VaultIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { leaveScreen } from '../../components/unsaved-changes'
import { CreateVaultForm } from './CreateVaultForm'
import { RecentVaultList } from './RecentVaultList'

const MENU_ID = 'vault-menu'

/** O nome do vault aberto, que abre a lista para trocar (RF-50). */
export function VaultSwitcher({ current, recent }: { current: VaultSummary; recent: VaultSummary[] }) {
  const t = useTexts()
  const menuRef = useRef<HTMLDivElement>(null)
  const [creating, setCreating] = useState(false)
  const others = recent.filter(({ path }) => path !== current.path)

  function startCreating() {
    menuRef.current?.hidePopover()
    setCreating(true)
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={MENU_ID}
        aria-label={t.vaults.current(current.name)}
        title={current.path}
        className="flex size-12 items-center gap-3 rounded-control bg-soft p-1 text-left lg:h-auto lg:w-full lg:p-3"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-inner bg-accent text-on-accent">
          <VaultIcon size={20} aria-hidden="true" />
        </span>
        <span className="hidden min-w-0 flex-1 lg:block">
          <span className="block truncate leading-tight font-semibold">{current.name}</span>
          <span className="text-caption text-ink-2">{t.vaults.opened}</span>
        </span>
        <SwitchIcon size={20} aria-hidden="true" className="hidden shrink-0 lg:block" />
      </button>
      {/* O popover nativo já fecha com Esc ou com um clique fora. */}
      <div
        ref={menuRef}
        id={MENU_ID}
        popover="auto"
        aria-label={t.vaults.switch}
        className="fixed inset-auto m-0 mb-3 max-h-[calc(100vh-8rem)] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-note bg-surface p-4 text-ink shadow-raised inset-ring inset-ring-raise transition-[opacity,scale] duration-360 ease-smooth starting:scale-90 starting:opacity-0 [position-area:top_span-right] [position-try-fallbacks:top_span-left]"
      >
        {others.length > 0 && (
          <>
            <p className="px-4 pb-2 text-sm font-semibold">{t.vaults.switchTo}</p>
            <RecentVaultList vaults={others} />
          </>
        )}
        <div className={`flex flex-wrap gap-3 ${others.length > 0 ? 'mt-3' : ''}`}>
          <Button icon={AddIcon} onClick={() => leaveScreen(startCreating)}>
            {t.vaults.create}
          </Button>
          <Button icon={OpenFolderIcon} onClick={() => leaveScreen(() => void window.mairu.vaults.openFolder())}>
            {t.vaults.openFolder}
          </Button>
        </div>
      </div>
      {creating && (
        <Dialog labelledBy="create-vault-title" onClose={() => setCreating(false)}>
          <CreateVaultForm onCancel={() => setCreating(false)} />
        </Dialog>
      )}
    </>
  )
}
