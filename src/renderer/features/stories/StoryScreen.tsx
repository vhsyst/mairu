import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import type { StoryDetails } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { pausePlayback } from '../../components/audio-playback'
import { AudioPlayer } from '../../components/AudioPlayer'
import { Card } from '../../components/Card'
import { DeleteConfirmation } from '../../components/DeleteConfirmation'
import { IconButton } from '../../components/IconButton'
import { MarkdownText } from '../../components/MarkdownText'
import { useVaultData } from '../vaults/use-vault-data'
import { describeDeletion, LOAD_ERROR } from './messages'

/** A história inteira, com o player geral e um card por parte. */
export function StoryScreen({
  id,
  onClose,
  onEdit,
}: {
  id: string
  onClose: () => void
  onEdit: (story: StoryDetails) => void
}) {
  const load = useCallback(() => window.mairu.stories.show(id), [id])
  const result = useVaultData(load)
  const story = result.status === 'ready' ? result.data : null
  /** Como ela estava ao abrir a confirmação. */
  const [deleting, setDeleting] = useState<StoryDetails | null>(null)

  function startDeleting(story: StoryDetails) {
    // O diálogo cobre a tela, e o botão de pausar ficaria fora de alcance.
    pausePlayback()
    setDeleting(story)
  }

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <IconButton icon={ArrowLeft} label="Voltar para as histórias" onClick={onClose} />
        {story && (
          <>
            <h1 className="min-w-0 flex-1 basis-48 break-words">{story.title}</h1>
            <div className="flex items-center gap-3">
              <IconButton icon={Pencil} label="Editar história" onClick={() => onEdit(story)} />
              <IconButton icon={Trash2} label="Excluir história" onClick={() => startDeleting(story)} />
            </div>
          </>
        )}
      </header>
      {result.status === 'failed' && <AlertMessage>{LOAD_ERROR}</AlertMessage>}
      {result.status === 'ready' && !story && <AlertMessage>Esta história não existe mais neste vault.</AlertMessage>}
      {story && (
        <>
          {story.audio && <AudioPlayer key={story.audio} path={story.audio} label="áudio da história" />}
          <ol aria-label="Partes" className="flex flex-col gap-4">
            {story.parts.map((part, index) => (
              <li key={part.id ?? index}>
                <Card aria-labelledby={`part-${index}-title`} className="flex flex-col gap-4">
                  <h2 id={`part-${index}-title`} className="text-base">
                    Parte {index + 1}
                  </h2>
                  {part.text && (
                    <div className="text-xl leading-[1.75]">
                      <MarkdownText>{part.text}</MarkdownText>
                    </div>
                  )}
                  {part.audio && (
                    <AudioPlayer key={part.audio} path={part.audio} label={`áudio da parte ${index + 1}`} />
                  )}
                </Card>
              </li>
            ))}
          </ol>
        </>
      )}
      {deleting && (
        <DeleteConfirmation
          title={`Excluir “${deleting.title}”?`}
          description={describeDeletion(deleting.notes)}
          onConfirm={() => window.mairu.stories.delete(id, deleting.revision, deleting.notes)}
          onDeleted={onClose}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  )
}
