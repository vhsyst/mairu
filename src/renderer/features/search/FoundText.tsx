import { useEffect } from 'react'
import { areaOf, paintHighlights, textOf, toDomRanges } from '../notes/text-highlight'

const SHOWN_MS = 3000
/** A tela busca os dados dela antes de mostrar o texto. */
const WAIT_MS = 5000

/** Um resultado da busca que acabou de ser aberto. */
export interface FoundPlace {
  /** Os elementos com o texto, que podem ainda não estar na tela. */
  selector: string
  search: string
}

/** Leva até o texto achado e o destaca por um instante. Não muda a página nem grava nada (RN-31). */
export function FoundText({ selector, search }: FoundPlace) {
  useEffect(() => {
    let active = true
    let hide: ReturnType<typeof setTimeout> | undefined

    async function show(elements: HTMLElement[]) {
      const [first] = elements
      if (!first) return
      const found = await Promise.all(
        elements.map(async (element) => {
          const ranges = await window.mairu.search.locate(search, textOf(element)).catch(() => [])
          return ranges.flatMap((range) => toDomRanges(element, range))
        }),
      )
      if (!active) return
      const ranges = found.flat()
      // O Tab continua daqui.
      first.closest<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true })
      const target = ranges[0]?.startContainer.parentElement ?? first
      target.scrollIntoView({ block: 'center' })
      // Em um parágrafo mais alto que a janela, a palavra ainda pode estar fora dela.
      const area = areaOf(ranges.slice(0, 1))
      if (area && (area.top < 0 || area.bottom > window.innerHeight))
        window.scrollBy({ top: area.top - window.innerHeight / 3 })
      paintHighlights('found', ranges)
      hide = setTimeout(() => paintHighlights('found', []), SHOWN_MS)
    }

    const elementsNow = () => [...document.querySelectorAll<HTMLElement>(selector)]
    const observer = new MutationObserver(() => {
      const elements = elementsNow()
      if (elements.length === 0) return
      stopWaiting()
      void show(elements)
    })
    const giveUp = setTimeout(() => observer.disconnect(), WAIT_MS)
    const stopWaiting = () => {
      observer.disconnect()
      clearTimeout(giveUp)
    }
    const elements = elementsNow()
    if (elements.length > 0) {
      clearTimeout(giveUp)
      void show(elements)
    } else observer.observe(document.body, { childList: true, subtree: true })

    return () => {
      active = false
      stopWaiting()
      clearTimeout(hide)
      paintHighlights('found', [])
    }
  }, [selector, search])
  return null
}
