import type { ComponentProps } from 'react'
import { GoIcon, type Icon, LoadingIcon } from './icons'

const CIRCLED = 'group h-12 pr-6 pl-1.5'
const VARIANTS = {
  /** A ação principal da tela ou do card. No máximo um por card. */
  highlight: `${CIRCLED} bg-accent text-on-accent`,
  /** O mesmo, dentro do bloco de destaque. */
  inverse: `${CIRCLED} bg-on-inverse text-inverse`,
  primary: 'h-12 bg-accent px-6 text-on-accent',
  secondary:
    'h-12 border-[1.5px] border-accent px-6 text-accent enabled:hover:bg-accent enabled:hover:text-on-accent',
  /** O secundário, dentro do bloco de destaque. */
  'inverse-secondary':
    'h-12 border-[1.5px] border-on-inverse px-6 text-on-inverse enabled:hover:bg-on-inverse enabled:hover:text-inverse',
  quiet: 'h-12 px-6 text-accent enabled:hover:bg-soft',
}
const CIRCLES: Partial<Record<keyof typeof VARIANTS, string>> = {
  highlight: 'bg-on-accent text-accent',
  inverse: 'bg-inverse text-on-inverse',
}
const DISABLED =
  'disabled:border-[1.5px] disabled:border-dashed disabled:border-line-strong disabled:bg-soft disabled:text-ink-2'

export function Button({
  variant = 'secondary',
  icon: ButtonIcon,
  loading = false,
  disabled,
  children,
  ...props
}: Omit<ComponentProps<'button'>, 'className'> & {
  variant?: keyof typeof VARIANTS
  /** Nos botões de destaque, entra no lugar da seta. */
  icon?: Icon
  /** Não aceita outro clique, mas continua com a aparência normal. */
  loading?: boolean
}) {
  const circle = CIRCLES[variant]
  const SquareIcon = ButtonIcon ?? GoIcon
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`springy relative inline-flex shrink-0 items-center justify-center gap-2.5 rounded-control font-semibold whitespace-nowrap enabled:hover:scale-103 ${VARIANTS[variant]} ${loading ? '' : DISABLED}`}
    >
      <span className={`inline-flex items-center gap-2.5 ${loading ? 'animate-late-out' : ''}`}>
        {circle && (
          <span className={`springy grid size-9 place-items-center rounded-inner ${ButtonIcon ? '' : 'group-hover:rotate-45'} ${circle}`}>
            <SquareIcon size={20} aria-hidden="true" />
          </span>
        )}
        {!circle && ButtonIcon && <ButtonIcon size={20} aria-hidden="true" />}
        {children}
      </span>
      {loading && (
        <span className="animate-late-in absolute">
          <LoadingIcon size={20} aria-hidden="true" className="animate-spin" />
        </span>
      )}
    </button>
  )
}
