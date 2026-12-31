import { useTexts } from '../../components/language-store'
export function ReviewProgress({ done, total }: { done: number; total: number }) {
  const t = useTexts()
  return (
    <>
      <div
        role="progressbar"
        aria-label={t.review.progress}
        aria-valuemin={0}
        aria-valuenow={done}
        aria-valuemax={total}
        className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-surface"
      >
        <div
          style={{ translate: `${(done / total) * 100 - 100}%` }}
          className="h-full rounded-full bg-accent transition-[translate] duration-360 ease-smooth"
        />
      </div>
      <span className="font-semibold tabular-nums">
        {t.common.position(done, total)}
      </span>
    </>
  )
}
