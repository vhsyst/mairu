import type { ListeningSession } from '../../domain/listening/listening-session'
import type { VaultIndexPort } from '../ports'

export interface SessionDetails extends ListeningSession {
  /** Enviada de volta ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
}

/** Da mais recente à mais antiga (RF-44). No mesmo dia, a ordem é fixa, mas sem significado. */
export function listSessions(index: Pick<VaultIndexPort, 'items'>): SessionDetails[] {
  return index
    .items('listening')
    .map(({ revision, value }) => ({ ...value, revision }))
    .sort((a, b) => (a.date === b.date ? (a.id < b.id ? -1 : 1) : a.date < b.date ? 1 : -1))
}
