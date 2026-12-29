/** A largura da pilha em um bloco `@container`: ela diminui antes de encostar no texto. */
const WIDTH = '[--pile:6.125rem] sm:[--pile:min(9.25rem,100cqw-17.25rem)]'

/** O espaço que o conteúdo ao lado da pilha deixa livre. */
export const BESIDE_PILE = `${WIDTH} pr-[calc(var(--pile)+2.5rem)] sm:pr-[calc(var(--pile)+4.5rem)]`

const SHEET =
  'absolute inset-0 origin-bottom rounded-note transition-[rotate,translate] duration-360 ease-spring'

/** A pilha decorativa do deck do dia. Abre em leque com o mouse sobre o bloco `group/deck`. */
export function CardPile() {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute right-13 bottom-7 -z-10 aspect-7/9 w-(--pile) sm:inset-y-0 sm:right-20 sm:my-auto ${WIDTH}`}
    >
      <div
        className={`${SHEET} translate-x-2 rotate-15 bg-line-inverse motion-safe:group-hover/deck:translate-x-3.5 motion-safe:group-hover/deck:rotate-24`}
      />
      <div className={`${SHEET} rotate-6 bg-on-inverse-2 motion-safe:group-hover/deck:rotate-9`} />
      <div
        className={`${SHEET} flex -rotate-4 flex-col justify-center gap-[8%] bg-on-inverse px-[16%] motion-safe:group-hover/deck:-translate-y-1.5 motion-safe:group-hover/deck:-rotate-8`}
      >
        <span className="h-[7%] rounded-full bg-on-inverse-2" />
        <span className="h-[7%] w-[72%] rounded-full bg-mark" />
        <span className="h-[7%] w-[46%] rounded-full bg-on-inverse-2" />
      </div>
    </div>
  )
}
