import { WalletCards } from 'lucide-react'
import type { StoryDetails } from '../../../shared/ipc'
import { Button } from '../../components/Button'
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
  return (
    <ul aria-label="Decks da história" className="flex flex-wrap gap-x-5 gap-y-3">
      {decks.map(({ id, name, cards }) => (
        <li key={id} className="flex max-w-full min-w-0 items-center gap-1">
          <LinkPill icon={WalletCards} name={name} onOpen={() => onOpen(id)} />
          {cards > 0 && (
            <Button variant="quiet" aria-label={`Folhear ${name}`} onClick={() => onBrowse(id)}>
              Folhear
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}
