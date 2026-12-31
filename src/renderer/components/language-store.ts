import { create } from 'zustand'
import type { LanguageChoice, LanguageState } from '../../shared/ipc'
import { type Texts, textsOf } from '../../shared/locales'

export type { Texts }

interface LanguageStore extends LanguageState {
  /** Até o processo principal responder, nada é desenhado, para a tela não piscar em outro idioma. */
  ready: boolean
  /** A última escolha vale agora, mas não foi guardada. */
  failed: boolean
}

export const useLanguage = create<LanguageStore>(() => ({
  choice: 'system',
  language: 'en',
  ready: false,
  failed: false,
}))

/** Os textos no idioma atual. O componente é redesenhado quando ele muda (RN-57). */
export function useTexts(): Texts {
  return textsOf(useLanguage((state) => state.language))
}

/** Acompanha o idioma guardado no processo principal. Devolve a função que para de acompanhar. */
export function followLanguage(): () => void {
  let latest = false
  const show = (state: LanguageState) => {
    // O leitor de tela e a escolha da fonte usam o idioma da página.
    document.documentElement.lang = state.language
    useLanguage.setState({ ...state, ready: true })
  }
  const stop = window.mairu.language.onChanged((state) => {
    latest = true
    show(state)
  })
  window.mairu.language.get().then(
    // Um aviso que chegou durante o pedido é mais novo que a resposta.
    (state) => !latest && show(state),
    () => !latest && useLanguage.setState({ ready: true }),
  )
  return () => {
    latest = true
    stop()
  }
}

export async function chooseLanguage(choice: LanguageChoice): Promise<void> {
  const saved = await window.mairu.language.change(choice).catch(() => false)
  useLanguage.setState({ failed: !saved })
}
