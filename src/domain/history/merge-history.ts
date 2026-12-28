import type { HistoryEvent, UndoEvent } from './history-event'

/** Um evento que conta: não foi desfeito nem é o próprio `undo`. */
export type EffectiveEvent = Exclude<HistoryEvent, UndoEvent>

/**
 * Junta os eventos de todos os arquivos, do mais antigo ao mais novo. O resultado não depende da ordem
 * em que os arquivos foram lidos, para duas máquinas calcularem o mesmo (RN-50, RN-51).
 */
export function mergeHistory(files: Iterable<readonly HistoryEvent[]>): EffectiveEvent[] {
  const byId = new Map<string, HistoryEvent>()
  for (const events of files) {
    for (const event of events) {
      const known = byId.get(event.id)
      if (!known || comesBefore(event, known)) byId.set(event.id, event)
    }
  }

  // Antes de filtrar: o `undo` pode estar em um arquivo lido antes do da revisão.
  const undone = new Set<string>()
  for (const event of byId.values()) if (event.type === 'undo') undone.add(event.target)

  const effective: { event: EffectiveEvent; instant: number }[] = []
  for (const event of byId.values()) {
    if (event.type === 'undo' || (event.type === 'review' && undone.has(event.id))) continue
    effective.push({ event, instant: Date.parse(event.at) })
  }
  return effective
    .sort((a, b) => a.instant - b.instant || (a.event.id < b.event.id ? -1 : 1))
    .map(({ event }) => event)
}

/** Escolha estável entre dois eventos com o mesmo id: o de menor instante e, no empate, o de menor texto. */
function comesBefore(a: HistoryEvent, b: HistoryEvent): boolean {
  const difference = Date.parse(a.at) - Date.parse(b.at)
  return difference === 0 ? textOf(a) < textOf(b) : difference < 0
}

const textOf = (event: HistoryEvent) => JSON.stringify(event, Object.keys(event).sort())
