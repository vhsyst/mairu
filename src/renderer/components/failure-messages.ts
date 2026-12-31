import type { BlockedByFile } from '../../shared/ipc'
import type { Texts } from './language-store'

export function describeBlockedSave({ files }: Texts, blocked: BlockedByFile): string {
  return blocked.status === 'problem' ? files.saveBlocked(blocked.path) : files.saveChanged
}

export function describeBlockedMove({ files }: Texts, blocked: BlockedByFile): string {
  return blocked.status === 'problem' ? files.moveBlocked(blocked.path) : files.moveChanged
}

export function describeBlockedDeletion({ files }: Texts, blocked: BlockedByFile): string {
  return blocked.status === 'problem' ? files.deleteBlocked(blocked.path) : files.deleteChanged
}
