import { useEffect, useState } from 'react'
import { useVaults } from './vaults-store'

export type VaultData<T> = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; data: T }

/**
 * Busca de novo sempre que os itens do vault mudam, no app ou por fora. Até a resposta chegar, mantém
 * os dados anteriores. `load` precisa ser estável, para não buscar a cada desenho da tela. Mude
 * `refreshKey` para buscar de novo por outro motivo.
 */
export function useVaultData<T>(load: () => Promise<T>, refreshKey = 0): VaultData<T> {
  const version = useVaults(({ state }) => state?.contentVersion)
  const [result, setResult] = useState<VaultData<T>>({ status: 'loading' })

  useEffect(() => {
    let active = true
    load().then(
      (data) => active && setResult({ status: 'ready', data }),
      () => active && setResult({ status: 'failed' }),
    )
    return () => {
      active = false
    }
  }, [load, version, refreshKey])

  return result
}
