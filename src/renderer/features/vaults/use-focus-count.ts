import { useEffect, useState } from 'react'

/**
 * Aumenta quando a janela recebe o foco. Com o app aberto de um dia para o outro, nada muda nos
 * arquivos, mas "hoje" muda. Use como `refreshKey` do `useVaultData`.
 */
export function useFocusCount(): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const increase = () => setCount((current) => current + 1)
    window.addEventListener('focus', increase)
    return () => window.removeEventListener('focus', increase)
  }, [])
  return count
}
