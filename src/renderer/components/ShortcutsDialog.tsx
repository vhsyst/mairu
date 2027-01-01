import { useState } from 'react'
import { pausePlayback } from './audio-playback'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { useTexts } from './language-store'
import { useShortcuts } from './shortcuts'

/** A lista de atalhos, que abre com `?`. */
export function ShortcutsDialog() {
  const t = useTexts()
  const [open, setOpen] = useState(false)
  useShortcuts({
    help: () => {
      // O diálogo cobre a tela, e o botão de pausar ficaria fora de alcance.
      pausePlayback()
      setOpen(true)
    },
  })
  if (!open) return null

  const { actions } = t.shortcuts
  const groups: { name: string; items: [action: string, ...keys: string[]][] }[] = [
    {
      name: t.shortcuts.general,
      items: [
        [actions.search, 'Ctrl F'],
        [actions.replay, 'R'],
        [actions.edit, 'E'],
        [actions.help, '?'],
      ],
    },
    {
      name: t.review.label,
      items: [
        [t.review.showBack, t.review.spaceKey],
        [actions.rate, '1', '2', '3', '4'],
        [t.review.undo, 'Ctrl Z'],
      ],
    },
    { name: t.shortcuts.browsing, items: [[actions.browse, '←', '→']] },
    {
      name: t.shortcuts.story,
      items: [
        [actions.translation, 'T'],
        [actions.fontSize, 'Ctrl −', 'Ctrl +'],
        [actions.resetFont, 'Ctrl 0'],
      ],
    },
  ]
  return (
    <Dialog labelledBy="shortcuts-title" onClose={() => setOpen(false)}>
      <div className="flex flex-col gap-5">
        <h2 id="shortcuts-title">{t.shortcuts.title}</h2>
        {groups.map(({ name, items }) => (
          <section key={name} aria-label={name} className="flex flex-col gap-2">
            <h3 className="text-caption font-semibold text-ink-2">{name}</h3>
            <dl className="flex flex-col gap-2">
              {items.map(([action, ...keys]) => (
                <div key={action} className="flex items-center justify-between gap-4">
                  <dt>{action}</dt>
                  <dd className="flex shrink-0 gap-1.5">
                    {keys.map((key) => (
                      <kbd
                        key={key}
                        className="min-w-7 rounded-check border-[1.5px] border-line-strong px-1.5 py-1 text-center font-sans text-xs leading-none font-semibold"
                      >
                        {key}
                      </kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <div>
          <Button autoFocus onClick={() => setOpen(false)}>
            {t.common.close}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
