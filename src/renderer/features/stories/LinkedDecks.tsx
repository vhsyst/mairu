import type { StoryDetails } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { BrowseIcon, DecksIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { LinkPill } from '../../components/LinkPill'

/** Os decks ligados à história (RN-11). */
export function LinkedDecks({
  decks,
  onOpen,
  onBrowse,
}: {
  decks: StoryDetails['decks']
  onOpen: (id: string) => void
  onBrowse: (id: string) => void
}) {
  const t = useTexts()
  return (
    <ul aria-label={t.reading.decks} className="flex flex-wrap gap-x-5 gap-y-3">
      {decks.map(({ id, name, cards }) => (
        <li key={id} className="flex max-w-full min-w-0 items-center gap-1">
          <LinkPill icon={DecksIcon} name={name} onOpen={() => onOpen(id)} />
          {cards > 0 && (
            <Button variant="quiet" icon={BrowseIcon} aria-label={t.reading.browseDeck(name)} onClick={() => onBrowse(id)}>
              {t.reading.browse}
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}
