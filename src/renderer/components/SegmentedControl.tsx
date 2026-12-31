/** Escolhe uma entre poucas opções. São botões de opção comuns: as setas do teclado funcionam. */
export function SegmentedControl<T extends string | number>({
  legend,
  name,
  options,
  labelOf = String,
  value,
  onChange,
}: {
  legend: string
  name: string
  options: readonly T[]
  /** O texto de cada opção, se não for o próprio valor. */
  labelOf?: (option: T) => string
  /** `null` se nada foi escolhido. */
  value: T | null
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex gap-1 rounded-control bg-soft p-1">
        {options.map((option) => (
          <label
            key={option}
            className="relative grid h-11 min-w-11 flex-1 cursor-pointer place-items-center rounded-inner font-semibold text-ink-2 transition-colors duration-200 hover:text-ink has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus)"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={option === value}
              onChange={() => onChange(option)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {labelOf(option)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
