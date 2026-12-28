import { useEffect, useState } from 'react'

const DURATION = 700

/** Conta de zero até o valor ao aparecer. Depois, uma mudança é mostrada na hora. */
export function CountUp({ value }: { value: number }) {
  const [share, setShare] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0))

  useEffect(() => {
    const start = performance.now()
    let frame = requestAnimationFrame(function count(now) {
      const elapsed = Math.min(Math.max((now - start) / DURATION, 0), 1)
      setShare((share) => Math.max(share, 1 - (1 - elapsed) ** 3))
      if (elapsed < 1) frame = requestAnimationFrame(count)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return Math.round(value * share).toLocaleString('pt-BR')
}
