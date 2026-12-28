import type { Rating } from '../../../shared/ipc'
import { Button } from '../../components/Button'
import { HARD_HINT, RATINGS, SKIP } from './messages'

/** Antes de virar o card, só "Pular" (RN-18). */
export function RatingButtons({ flipped, onAnswer }: { flipped: boolean; onAnswer: (rating: Rating) => void }) {
  const ratings = flipped ? RATINGS : RATINGS.filter(({ rating }) => rating === SKIP)
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Respostas" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ratings.map(({ rating, name, meaning }) => (
          <Button key={rating} onClick={() => onAnswer(rating)} aria-keyshortcuts={String(rating)}>
            <span className="block">
              {name} <kbd className="text-sm font-normal text-stone-600">{rating}</kbd>
            </span>
            <span className="block text-sm font-normal text-stone-600">{meaning}</span>
          </Button>
        ))}
      </div>
      {flipped && <p className="text-sm text-stone-600">{HARD_HINT}</p>}
    </div>
  )
}
