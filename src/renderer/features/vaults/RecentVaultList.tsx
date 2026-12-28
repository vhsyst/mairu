import type { VaultSummary } from '../../../shared/ipc'

const ROW_BUTTON = 'rounded hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-stone-900'

export function RecentVaultList({ vaults }: { vaults: VaultSummary[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {vaults.map(({ path, name }) => (
        <li key={path} className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => window.mairu.vaults.open(path)}
            className={`min-w-0 flex-1 px-3 py-2 text-left ${ROW_BUTTON}`}
          >
            <span className="block truncate font-medium">{name}</span>
            <span className="block text-sm break-all text-stone-600">
              {path}
            </span>
          </button>
          <button
            type="button"
            onClick={() => window.mairu.vaults.removeRecent(path)}
            aria-label={`Remover ${name} da lista`}
            title="Remover da lista. A pasta não é apagada."
            className={`px-3 py-2 text-stone-600 ${ROW_BUTTON}`}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  )
}
