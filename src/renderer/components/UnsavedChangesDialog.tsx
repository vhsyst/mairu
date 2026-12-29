import { Button } from './Button'
import { Dialog } from './Dialog'
import { useUnsavedChanges } from './unsaved-changes'

/** A pergunta de `leaveScreen`. */
export function UnsavedChangesDialog() {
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
        <h2 id="unsaved-changes-title">Sair sem salvar?</h2>
        <p>As mudanças desta tela serão perdidas.</p>
        <div className="flex flex-wrap gap-3">
          {/* O foco começa em continuar, para um Enter distraído não perder nada. */}
          <Button autoFocus onClick={stay}>
            Continuar editando
          </Button>
          <Button variant="primary" onClick={leave}>
            Sair sem salvar
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
