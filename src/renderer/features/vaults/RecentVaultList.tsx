import type { VaultSummary } from '../../../shared/ipc'
import { IconButton } from '../../components/IconButton'
import { CloseIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { leaveScreen } from '../../components/unsaved-changes'

export function RecentVaultList({ vaults }: { vaults: VaultSummary[] }) {
  const t = useTexts()
  return (
    <ul className="flex flex-col gap-1">
      {vaults.map(({ path, name }) => (
        <li key={path} className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => leaveScreen(() => void window.mairu.vaults.open(path))}
            className="min-h-14 min-w-0 flex-1 rounded-tile px-4 py-2 text-left transition-colors duration-200 hover:bg-soft"
          >
            <span className="block truncate font-semibold">{name}</span>
            <span className="block text-caption break-all text-ink-2">{path}</span>
          </button>
          <IconButton
            icon={CloseIcon}
            label={t.vaults.removeRecent(name)}
            title={t.vaults.removeRecentHint}
            tone="quiet"
            onClick={() => window.mairu.vaults.removeRecent(path)}
          />
        </li>
      ))}
    </ul>
  )
}
