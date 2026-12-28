import type { ComponentProps } from 'react'

const VARIANTS = {
  primary: 'bg-stone-900 text-white hover:bg-stone-700',
  secondary: 'border border-stone-500 bg-white text-stone-900 hover:bg-stone-100',
}

export function Button({
  variant = 'secondary',
  ...props
}: Omit<ComponentProps<'button'>, 'className'> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded px-4 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 disabled:opacity-50 ${VARIANTS[variant]}`}
    />
  )
}
