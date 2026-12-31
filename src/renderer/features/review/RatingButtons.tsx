import type { Rating } from '../../../shared/ipc'
import { useTexts } from '../../components/language-store'
import { RATINGS, SKIP } from './messages'

/** Antes de virar o card, só "Pular" (RN-18). O lugar das outras fica vazio, para nada pular na tela. */
export function RatingButtons({ flipped, onAnswer }: { flipped: boolean; onAnswer: (rating: Rating) => void }) {
  const t = useTexts()
  const ratings = flipped ? RATINGS : RATINGS.filter((rating) => rating === SKIP)
  return (
    <div className="@container flex flex-col gap-3">
      <div role="group" aria-label={t.review.answers} className="grid min-h-42 grid-cols-2 content-start gap-3 @2xl:min-h-20 @2xl:grid-cols-4">
        {ratings.map((rating) => (
          <button
            key={rating}
            type="button"
            onClick={() => onAnswer(rating)}
            aria-keyshortcuts={String(rating)}
            className="springy flex flex-col items-center gap-0.5 rounded-control bg-surface px-2 py-4 text-ink hover:-translate-y-1 hover:bg-accent hover:text-on-accent"
          >
            <span className="font-semibold">
              {t.review.ratings[rating].name} <kbd className="font-sans text-caption font-medium">{rating}</kbd>
            </span>
            <span className="text-caption">{t.review.ratings[rating].meaning}</span>
          </button>
        ))}
      </div>
      <p className="min-h-5 text-center text-caption text-ink-2">{flipped && t.review.hardHint}</p>
    </div>
  )
}
