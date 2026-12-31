import { CheckIcon } from './icons'

/** `label` é o texto ao lado. `name`, se houver, é o nome completo lido pelo leitor de tela. */
export function Checkbox({
  label,
  name,
  checked,
  onChange,
}: {
  label: string
  name?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="group inline-flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
      <span className="relative grid size-6.5 shrink-0 place-items-center">
        <input
          type="checkbox"
          aria-label={name}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 cursor-pointer appearance-none rounded-check border-2 border-line-strong bg-surface transition-colors duration-200 group-hover:border-accent checked:border-accent checked:bg-accent"
        />
        <CheckIcon
          size={18}
          weight="bold"
          aria-hidden="true"
          className="pointer-events-none relative scale-0 text-on-accent transition-[scale] duration-360 ease-spring peer-checked:scale-100"
        />
      </span>
      {label}
    </label>
  )
}
