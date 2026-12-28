import { create } from 'zustand'
import type { VaultsState } from '../../../shared/ipc'

interface VaultsStore {
  /** `null` até o processo principal responder. */
  state: VaultsState | null
  failed: boolean
}

export const useVaults = create<VaultsStore>(() => ({ state: null, failed: false }))

/** Acompanha o estado guardado no processo principal. Devolve a função que para de acompanhar. */
export function followVaults(): () => void {
  let active = true
  let changed = false
  const stop = window.mairu.vaults.onStateChanged((state) => {
    changed = true
    // Antes da primeira resposta, os recentes ainda podem não ter sido lidos.
    if (useVaults.getState().state) useVaults.setState({ state })
  })
  const load = async () => {
    // Um aviso que chegou durante o pedido pode ser mais novo que a resposta.
    let state: VaultsState
    do {
      changed = false
      state = await window.mairu.vaults.getState()
    } while (changed && active)
    if (active) useVaults.setState({ state })
  }
  load().catch(() => active && useVaults.setState({ failed: true }))
  return () => {
    active = false
    stop()
  }
}
