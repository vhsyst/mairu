import { useEffect } from 'react'
import { create } from 'zustand'

interface UnsavedChanges {
  dirty: boolean
  /** O que o usuário pediu e espera a confirmação dele. */
  leaving: (() => void) | null
}

export const useUnsavedChanges = create<UnsavedChanges>(() => ({ dirty: false, leaving: null }))

/** Executa `action`, que tira a tela atual. Se houver mudanças não salvas, pergunta antes. */
export function leaveScreen(action: () => void): void {
  if (useUnsavedChanges.getState().dirty) useUnsavedChanges.setState({ leaving: action })
  else action()
}

/** Avisa que a tela tem mudanças que se perderiam ao sair dela ou ao fechar a janela. */
export function useProtectChanges(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return
    // O processo principal faz a pergunta: o Electron não mostra a do navegador.
    const holdWindow = (event: BeforeUnloadEvent) => event.preventDefault()
    useUnsavedChanges.setState({ dirty: true })
    window.addEventListener('beforeunload', holdWindow)
    return () => {
      useUnsavedChanges.setState({ dirty: false })
      window.removeEventListener('beforeunload', holdWindow)
    }
  }, [dirty])
}
