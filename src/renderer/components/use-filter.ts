import { useDeferredValue, useState } from 'react'

/**
 * O filtro de uma lista. O campo mostra `filter` na hora, e a lista usa `applied`, que pode chegar um
 * pouco depois: assim uma lista grande nunca atrasa a digitação. Para isso, ela precisa ser um `memo`.
 */
export function useFilter<Filter>(filter: Filter, onChange: (filter: Filter) => void) {
  const [touched, setTouched] = useState(false)
  return {
    applied: useDeferredValue(filter),
    /** Só na chegada à tela: os itens não repetem a animação de entrada a cada letra. */
    entering: !useDeferredValue(touched),
    change: (next: Filter) => {
      setTouched(true)
      onChange(next)
    },
  }
}
