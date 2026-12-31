import { Button } from './Button'
import { Dialog } from './Dialog'
import { LeaveIcon } from './icons'
import { useTexts } from './language-store'
import { useUnsavedChanges } from './unsaved-changes'

/** A pergunta de `leaveScreen`. */
export function UnsavedChangesDialog() {
  const t = useTexts()
  const leaving = useUnsavedChanges((state) => state.leaving)
  if (!leaving) return null
  const stay = () => useUnsavedChanges.setState({ leaving: null })

  function leave() {
    useUnsavedChanges.setState({ dirty: false, leaving: null })
    leaving?.()
  }

  return (
    <Dialog labelledBy="unsaved-changes-title" onClose={stay}>
      <div className="flex flex-col gap-5">
        <h2 id="unsaved-changes-title">{t.unsaved.title}</h2>
        <p>{t.unsaved.description}</p>
        <div className="flex flex-wrap gap-3">
          {/* O foco começa em continuar, para um Enter distraído não perder nada. */}
          <Button autoFocus onClick={stay}>
            {t.unsaved.stay}
          </Button>
          <Button variant="primary" icon={LeaveIcon} onClick={leave}>
            {t.unsaved.leave}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
