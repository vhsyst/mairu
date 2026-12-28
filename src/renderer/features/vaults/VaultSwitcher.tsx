import { useRef, useState } from 'react'
import type { VaultSummary } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { CreateVaultForm } from './CreateVaultForm'
import { RecentVaultList } from './RecentVaultList'

const MENU_ID = 'vault-menu'

/** O nome do vault aberto, que abre a lista para trocar (RF-50). */
export function VaultSwitcher({ current, recent }: { current: VaultSummary; recent: VaultSummary[] }) {
  const menuRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [creating, setCreating] = useState(false)
  const others = recent.filter(({ path }) => path !== current.path)

  function startCreating() {
    menuRef.current?.hidePopover()
    setCreating(true)
    dialogRef.current?.showModal()
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={MENU_ID}
        title={current.path}
        className="max-w-full truncate rounded px-3 py-2 font-semibold hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-stone-900"
      >
        <span className="sr-only">Vault: </span>
        {current.name} <span aria-hidden="true">▾</span>
      </button>
      {/* O popover nativo já fecha com Esc ou com um clique fora. */}
      <div
        ref={menuRef}
        id={MENU_ID}
        popover="auto"
        aria-label="Trocar de vault"
        className="fixed top-14 left-4 m-0 max-h-[calc(100vh-5rem)] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto rounded border border-stone-300 bg-white p-3 text-stone-900 shadow-lg"
      >
        {others.length > 0 && <RecentVaultList vaults={others} />}
        <div className="mt-2 flex flex-wrap gap-2">
          <Button onClick={startCreating}>Criar vault</Button>
          <Button onClick={() => window.mairu.vaults.openFolder()}>Abrir pasta</Button>
        </div>
      </div>
      <dialog
        ref={dialogRef}
        onClose={() => setCreating(false)}
        aria-labelledby="create-vault-title"
        className="m-auto w-lg max-w-[calc(100vw-2rem)] rounded bg-stone-50 p-6 text-stone-900 backdrop:bg-black/40"
      >
        {creating && <CreateVaultForm onCancel={() => dialogRef.current?.close()} />}
      </dialog>
    </>
  )
}
