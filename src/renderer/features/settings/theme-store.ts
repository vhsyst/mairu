import { create } from 'zustand'
import type { Theme, ThemeState } from '../../../shared/ipc'

interface ThemeStore extends ThemeState {
  /** A última escolha vale agora, mas não foi guardada. */
  failed: boolean
}

export const useTheme = create<ThemeStore>(() => ({
  // Até o processo principal responder. O tema na tela já é o certo.
  theme: 'system',
  dark: matchMedia('(prefers-color-scheme: dark)').matches,
  failed: false,
}))

/** Acompanha o tema guardado no processo principal. Devolve a função que para de acompanhar. */
export function followTheme(): () => void {
  let latest = false
  const stop = window.mairu.theme.onChanged((state) => {
    latest = true
    useTheme.setState(state)
  })
  window.mairu.theme.get().then(
    // Um aviso que chegou durante o pedido é mais novo que a resposta.
    (state) => !latest && useTheme.setState(state),
    () => undefined,
  )
  return () => {
    latest = true
    stop()
  }
}

export async function chooseTheme(theme: Theme): Promise<void> {
  const saved = await window.mairu.theme.change(theme).catch(() => false)
  useTheme.setState({ failed: !saved })
}
