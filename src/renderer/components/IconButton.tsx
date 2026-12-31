import type { ComponentProps } from 'react'
import type { Icon } from './icons'

const TONES = {
  surface: 'size-12 bg-surface text-ink enabled:hover:bg-soft',
  accent: 'size-11 bg-accent text-on-accent',
  /** O mesmo, dentro do bloco de destaque. */
  inverse: 'size-11 bg-on-inverse text-inverse',
  /** Pequeno e sem fundo, para as linhas de uma lista. */
  quiet: 'size-10 text-ink-2 enabled:hover:bg-soft enabled:hover:text-ink',
}

/** Um botão redondo só com o ícone. `label` é o nome lido pelo leitor de tela. */
export function IconButton({
  icon: ButtonIcon,
  label,
  tone = 'surface',
  shortcut,
  ...props
}: Omit<ComponentProps<'button'>, 'className' | 'children' | 'aria-label'> & {
  icon: Icon
  label: string
  tone?: keyof typeof TONES
  /** A tecla que faz o mesmo, mostrada na dica. */
  shortcut?: string
}) {
  return (
    <button
      type="button"
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-keyshortcuts={shortcut}
      {...props}
      aria-label={label}
      className={`springy grid shrink-0 place-items-center rounded-full enabled:hover:scale-108 disabled:border-[1.5px] disabled:border-dashed disabled:border-line-strong disabled:bg-soft disabled:text-ink-2 ${TONES[tone]}`}
    >
      <ButtonIcon size={20} aria-hidden="true" />
    </button>
  )
}
