import type { ComponentProps } from 'react'

const FIELD = 'w-full rounded border border-stone-500 bg-white px-3 py-2 placeholder:text-stone-600'

export function TextField({ label, ...props }: Omit<ComponentProps<'input'>, 'className'> & { label: string }) {
  return (
    <label className="flex flex-col gap-1">
      {label}
      <input {...props} className={FIELD} />
    </label>
  )
}

export function TextArea({ label, ...props }: Omit<ComponentProps<'textarea'>, 'className'> & { label: string }) {
  return (
    <label className="flex flex-col gap-1">
      {label}
      <textarea rows={3} {...props} className={FIELD} />
    </label>
  )
}
