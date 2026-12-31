import type { ComponentProps } from 'react'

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
