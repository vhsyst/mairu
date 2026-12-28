const DURATION = 320

/**
 * Anima a saída de um card já respondido. É só uma cópia, sem foco nem clique: o próximo card já está
 * na tela e responde na hora. Uma saída nova interrompe a anterior.
 */
export function playCardExit(card: HTMLElement, stage: HTMLElement, side: 'left' | 'right'): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const copy = card.cloneNode(true) as HTMLElement
  copy.inert = true
  copy.ariaHidden = 'true'
  copy.classList.remove('animate-deal')
  stage.replaceChildren(copy)
  const direction = side === 'left' ? -1 : 1
  const animation = copy.animate(
    { transform: ['none', `translateX(${direction * 70}%) rotate(${direction * 8}deg)`], opacity: [1, 0] },
    { duration: DURATION, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' },
  )
  animation.onfinish = () => copy.remove()
}
