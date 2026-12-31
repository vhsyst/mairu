import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { StickyDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { IconButton } from '../../components/IconButton'
import { AddIcon, DeleteIcon, EditIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { MarkdownText } from '../../components/MarkdownText'
import { useVaultData } from '../vaults/use-vault-data'
import { StickyForm } from './StickyForm'

/** O post-it em edição. Sem `sticky`, é um novo. A `key` muda a cada abertura. */
export interface StickyEditor {
  key: number
  /** Como ele estava ao começar: se mudar por fora, salvar precisa falhar. */
  sticky: StickyDetails | null
}

/** Os post-its gerais da história, do mais antigo ao mais novo (RF-19). */
export function StickyNotes({
  storyId,
  editor,
  onEdit,
  onClose,
  onAnnounce,
  onDraftChange,
}: {
  storyId: string
  editor: StickyEditor | null
  /** `null` começa um novo. */
  onEdit: (sticky: StickyDetails | null) => void
  onClose: () => void
  onAnnounce: (message: string) => void
  onDraftChange: (dirty: boolean) => void
}) {
  const t = useTexts()
  const load = useCallback(() => window.mairu.notes.listStickies(storyId), [storyId])
  const result = useVaultData(load)
  const [deleting, setDeleting] = useState<StickyDetails | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const editButtonsRef = useRef(new Map<string, HTMLButtonElement>())
  /** Para onde vai o foco quando o formulário ou a confirmação sair: um post-it, o botão de novo ou a seção. */
  const focusRef = useRef<{ id: string } | 'new' | 'section' | null>(null)

  // Depois que a confirmação saiu, porque ela também devolve o foco.
  useLayoutEffect(() => {
    const target = focusRef.current
    if (editor || deleting || !target) return
    focusRef.current = null
    const button = target === 'new' ? newButtonRef.current : null
    const element = typeof target === 'object' ? editButtonsRef.current.get(target.id) : button
    ;(element ?? sectionRef.current)?.focus()
  }, [editor, deleting])

  const saved = result.status === 'ready' ? result.data : []
  const edited = editor?.sticky
  // Um post-it que sumiu por fora continua na tela até o fim da edição, para o texto não se perder.
  const stickies = edited && !saved.some(({ id }) => id === edited.id) ? [...saved, edited] : saved

  function finish(target: { id: string } | 'new', message?: string) {
    focusRef.current = target
    if (message) onAnnounce(message)
    onClose()
  }

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby="stickies-title"
      className="flex min-w-0 flex-col gap-3 outline-none"
    >
      <h3 id="stickies-title" className="px-3 pt-2 font-semibold">
        {t.notes.stickies}
      </h3>
      <AlertMessage>{result.status === 'failed' && t.notes.stickiesLoadError}</AlertMessage>
      {result.status === 'ready' && stickies.length === 0 && !editor && (
        <p className="px-3 text-sm text-ink-2">{t.notes.noStickies}</p>
      )}
      {stickies.length > 0 && (
        <ul aria-labelledby="stickies-title" className="flex flex-col gap-3">
          {stickies.map((sticky) => (
            <li key={sticky.id} className="min-w-0 rounded-note bg-soft p-4">
              {editor && edited?.id === sticky.id ? (
                <StickyForm
                  key={editor.key}
                  original={edited.text}
                  onSave={(text) => window.mairu.notes.edit(edited.id, edited.revision, text)}
                  onSaved={() => finish(edited, t.notes.stickySaved)}
                  onCancel={() => finish(edited)}
                  onDraftChange={onDraftChange}
                />
              ) : (
                <div className="flex flex-col gap-2">
                  <div data-note={sticky.id}>
                    <MarkdownText>{sticky.text}</MarkdownText>
                  </div>
                  <div className="-mb-2 -ml-2 flex">
                    <IconButton
                      ref={(button) => {
                        if (button) editButtonsRef.current.set(sticky.id, button)
                        else editButtonsRef.current.delete(sticky.id)
                      }}
                      icon={EditIcon}
                      tone="quiet"
                      label={t.notes.editSticky}
                      onClick={() => onEdit(sticky)}
                    />
                    <IconButton
                      icon={DeleteIcon}
                      tone="quiet"
                      label={t.notes.deleteSticky}
                      onClick={() => setDeleting(sticky)}
                    />
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {editor && !edited ? (
        <div className="rounded-note bg-soft p-4">
          <StickyForm
            key={editor.key}
            original=""
            onSave={(text) => window.mairu.notes.createSticky(storyId, text)}
            onSaved={() => finish('new', t.notes.stickyCreated)}
            onCancel={() => finish('new')}
            onDraftChange={onDraftChange}
          />
        </div>
      ) : (
        <div>
          <Button ref={newButtonRef} variant="quiet" icon={AddIcon} onClick={() => onEdit(null)}>
            {t.notes.newSticky}
          </Button>
        </div>
      )}
      {deleting && (
        <DeleteConfirmation
          title={t.notes.deleteStickyTitle}
          description={t.common.movedToTrash}
          onConfirm={() => window.mairu.notes.delete(deleting.id, deleting.revision)}
          onDeleted={() => {
            focusRef.current = 'section'
            onAnnounce(t.notes.stickyDeleted)
            setDeleting(null)
          }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </section>
  )
}
