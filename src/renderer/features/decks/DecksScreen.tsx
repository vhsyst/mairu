import { type CSSProperties, memo, useMemo, useState } from 'react'
import type { DeckSummary } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { EmptyState } from '../../components/EmptyState'
import { AddIcon, DecksIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { ListFilters } from '../../components/ListFilters'
import { SelectField } from '../../components/TextField'
import { useFilter } from '../../components/use-filter'
import { DeckForm } from './DeckForm'
import { DeckScreen } from './DeckScreen'
import { ALL_DECKS, type DecksFilter, filterDecks, storiesOf } from './filter-decks'
import { useVaultData } from '../vaults/use-vault-data'

/** Do nono em diante, os decks entram juntos: esperar mais atrasaria a tela. */
const LAST_DELAYED = 7

/** O filtro da lista, guardado por quem abre a tela, para não se perder ao sair dela. */
interface ListFilter {
  filter: DecksFilter
  onFilter: (filter: DecksFilter) => void
}

const loadDecks = () => window.mairu.decks.list()

/** A lista de decks ou o deck aberto. */
export function DecksScreen({
  initialDeckId = null,
  initialCardId = null,
  filter,
  onFilter,
  onOpenStory,
}: ListFilter & {
  initialDeckId?: string | null
  /** Um card achado na busca, para a lista já começar com ele. */
  initialCardId?: string | null
  onOpenStory: (id: string) => void
}) {
  const [openDeckId, setOpenDeckId] = useState(initialDeckId)
  if (openDeckId !== null)
    return (
      <DeckScreen
        key={openDeckId}
        id={openDeckId}
        initialCardId={openDeckId === initialDeckId ? initialCardId : null}
        onClose={() => setOpenDeckId(null)}
        onOpenStory={onOpenStory}
      />
    )
  return <DeckList filter={filter} onFilter={onFilter} onOpen={setOpenDeckId} />
}

function DeckList({ filter, onFilter, onOpen }: ListFilter & { onOpen: (id: string) => void }) {
  const t = useTexts()
  const decks = useVaultData(loadDecks)
  const [creating, setCreating] = useState(false)
  const newDeck = (
    <Button variant="primary" icon={AddIcon} onClick={() => setCreating(true)}>
      {t.decks.new}
    </Button>
  )

  return (
    <section aria-labelledby="decks-title" className="flex flex-col gap-7">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
        <h1 id="decks-title">{t.decks.title}</h1>
        {decks.status === 'ready' && decks.data.length > 0 && newDeck}
      </div>
      {decks.status === 'failed' && <AlertMessage>{t.decks.loadError}</AlertMessage>}
      {decks.status === 'ready' && decks.data.length === 0 && (
        <EmptyState title={t.decks.empty} action={newDeck}>
          {t.decks.emptyDescription}
        </EmptyState>
      )}
      {decks.status === 'ready' && decks.data.length > 0 && (
        <FilteredDecks decks={decks.data} filter={filter} onFilter={onFilter} onOpen={onOpen} />
      )}
      {creating && (
        <Dialog labelledBy="deck-form-title" onClose={() => setCreating(false)}>
          <DeckForm deck={null} onCancel={() => setCreating(false)} onSaved={onOpen} />
        </Dialog>
      )}
    </section>
  )
}

function FilteredDecks({
  decks,
  filter,
  onFilter,
  onOpen,
}: ListFilter & { decks: DeckSummary[]; onOpen: (id: string) => void }) {
  const t = useTexts()
  const { applied, entering, change } = useFilter(filter, onFilter)
  const stories = useMemo(() => storiesOf(decks), [decks])
  /** Uma história que sumiu ou perdeu o último deck não está mais entre as opções, e deixa de filtrar. */
  const existing = (id: string | null) => (stories.some((story) => story.id === id) ? id : null)
  const storyId = existing(filter.storyId)
  const { search } = applied
  const appliedStoryId = existing(applied.storyId)
  const found = useMemo(
    () => filterDecks(decks, { search, storyId: appliedStoryId }),
    [decks, search, appliedStoryId],
  )
  return (
    <div className="flex flex-col gap-5">
      <ListFilters
        label={t.decks.search}
        search={filter.search}
        onSearch={(search) => change({ ...filter, search })}
        active={filter.search.trim() !== '' || storyId !== null}
        onClear={() => change(ALL_DECKS)}
        found={found.length}
        total={t.decks.count(decks.length)}
      >
        {stories.length > 0 && (
          <SelectField
            label={t.decks.storyFilter}
            options={[
              { value: '', name: t.decks.anyStory },
              ...stories.map(({ id, title }) => ({ value: id, name: title })),
            ]}
            value={storyId ?? ''}
            onChange={(id) => change({ ...filter, storyId: id || null })}
          />
        )}
      </ListFilters>
      <DeckGrid decks={found} entering={entering} onOpen={onOpen} />
    </div>
  )
}

const DeckGrid = memo(function DeckGrid({
  decks,
  entering,
  onOpen,
}: {
  decks: DeckSummary[]
  entering: boolean
  onOpen: (id: string) => void
}) {
  const t = useTexts()
  if (decks.length === 0) return null
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {decks.map(({ id, name, cards, stories }, index) => (
        <li
          key={id}
          style={{ '--order': Math.min(index, LAST_DELAYED) } as CSSProperties}
          className={`min-w-0 ${entering ? 'animate-rise' : ''}`}
        >
          <button
            type="button"
            onClick={() => onOpen(id)}
            className="group flex size-full min-h-44 flex-col items-start justify-between gap-5 rounded-card bg-surface p-5 text-left shadow-rest transition-[translate,box-shadow] duration-360 ease-smooth hover:-translate-y-1 hover:shadow-raised sm:p-7"
          >
            <span className="springy grid size-12 place-items-center rounded-control bg-soft group-hover:scale-108 group-hover:bg-accent group-hover:text-on-accent">
              <DecksIcon size={24} weight="duotone" aria-hidden="true" />
            </span>
            <span className="flex max-w-full flex-col gap-1.5">
              <span className="text-[1.375rem] leading-tight font-semibold tracking-tight break-words">{name}</span>
              <span className="text-ink-2">
                {stories.length > 0 ? `${t.cards.count(cards)} · ${t.stories.count(stories.length)}` : t.cards.count(cards)}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
})
