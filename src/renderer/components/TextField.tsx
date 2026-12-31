import type { ComponentProps } from 'react'
import { ShowMoreIcon } from './icons'

const LABEL = 'flex min-w-0 flex-col gap-2 text-sm font-semibold'
const FIELD =
  'w-full border-[1.5px] border-line-strong bg-surface px-5.5 text-base font-normal text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-ink-2 hover:border-accent focus:border-accent focus:ring-4 focus:ring-accent/22 focus:inset-ring focus:inset-ring-accent aria-invalid:border-2 aria-invalid:border-ink'

export function TextField({ label, ...props }: Omit<ComponentProps<'input'>, 'className'> & { label: string }) {
  return (
    <label className={LABEL}>
      {label}
      <input {...props} className={`h-13 rounded-control ${FIELD}`} />
    </label>
  )
}

/** Escolhe uma entre muitas opções, ou onde o controle segmentado não cabe. */
export function SelectField<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { value: T; name: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <label className={LABEL}>
      {label}
      <span className="relative">
        <select
          value={value}
          // Só há as opções acima.
          onChange={(event) => onChange(event.target.value as T)}
          className={`h-13 cursor-pointer appearance-none truncate rounded-control pr-12 ${FIELD}`}
        >
          {options.map(({ value, name }) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
        <ShowMoreIcon
          size={20}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-ink-2"
        />
      </span>
    </label>
  )
}

/** Com `grow`, o campo cresce com o texto, até quase a altura da janela. */
export function TextArea({
  label,
  grow = false,
  ...props
}: Omit<ComponentProps<'textarea'>, 'className'> & { label: string; grow?: boolean }) {
  return (
    <label className={LABEL}>
      {label}
      <textarea rows={3} {...props} className={`min-h-27 rounded-note py-4 ${grow ? 'field-sizing-content max-h-[60vh]' : ''} ${FIELD}`} />
    </label>
  )
}
