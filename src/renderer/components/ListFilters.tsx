import { type ReactNode, useRef } from 'react'
import { Button } from './Button'
import { ClearFiltersIcon } from './icons'
import { useTexts } from './language-store'
import { TextField } from './TextField'

/** O campo de busca de uma lista, os outros filtros em `children` e a quantidade de resultados (RF-05). */
export function ListFilters({
  label,
  search,
  onSearch,
  active,
  onClear,
  found,
  total,
  children,
}: {
  /** O nome do campo de busca. */
  label: string
  search: string
  onSearch: (search: string) => void
  /** Se algum filtro está em uso. */
  active: boolean
  onClear: () => void
  found: number
  /** A quantidade sem filtro, por extenso, como "12 histórias". */
  total: string
  children?: ReactNode
}) {
  const t = useTexts()
  const searchRef = useRef<HTMLInputElement>(null)
  const result = () => {
    if (!active) return total
    if (found > 0) return t.filters.found(found, total)
    return search.trim() ? t.filters.nothingWith(search.trim()) : t.filters.nothing
  }

  return (
    <div role="search" className="flex flex-col gap-2">
      <div className={`grid gap-5 ${children ? 'sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]' : ''}`}>
        <TextField
          ref={searchRef}
          label={label}
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
        {children}
      </div>
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-3">
        <p role="status" className="min-w-0 break-words text-ink-2">
          {result()}
        </p>
        {active && (
          <Button
            variant="quiet"
            icon={ClearFiltersIcon}
            onClick={() => {
              onClear()
              // O botão sai da tela, e o foco se perderia.
              searchRef.current?.focus()
            }}
          >
            {t.filters.clear}
          </Button>
        )}
      </div>
    </div>
  )
}
