import type { ListeningSummary, SessionDetails } from '../../../shared/ipc'

/** O resumo e todas as sessões, ou `null` sem vault aberto. */
export async function loadListening(): Promise<{ summary: ListeningSummary; sessions: SessionDetails[] } | null> {
  const [summary, sessions] = await Promise.all([
    window.mairu.listening.showSummary(),
    window.mairu.listening.list(),
  ])
  return summary && { summary, sessions }
}
