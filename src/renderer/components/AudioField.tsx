import { useRef } from 'react'
import { type AudioDraft, audioNameOf } from './audio-change'
import { Button } from './Button'
import { AttachIcon, DeleteIcon } from './icons'
import { useTexts } from './language-store'

/**
 * Escolhe, troca ou remove o áudio de um item, que só é copiado ao salvar. Com mais de um na mesma tela,
 * `owner` completa os nomes, com `storyOwner` ou `partOwner` dos textos.
 */
export function AudioField({
  owner,
  current,
  draft,
  onChange,
  onError,
}: {
  owner?: string
  current: string | null
  draft: AudioDraft
  onChange: (draft: AudioDraft) => void
  onError: (message: string) => void
}) {
  const t = useTexts()
  const chooseRef = useRef<HTMLButtonElement>(null)
  const audio = audioNameOf(draft, current)
  const chooseLabel = audio ? t.audio.replace : t.audio.choose

  async function choose() {
    try {
      const result = await window.mairu.audio.choose()
      if (result) onChange(result)
    } catch {
      onError(t.audio.chooseError)
    }
  }

  function remove() {
    onChange(null)
    // O botão que tinha o foco sai da tela.
    chooseRef.current?.focus()
  }

  return (
    <div role="group" aria-label={t.audio.group(owner)} className="flex flex-col items-start gap-2">
      <p className="text-caption break-all text-ink-2">{audio ? t.audio.current(audio) : t.audio.none}</p>
      <div className="flex flex-wrap gap-3">
        <Button ref={chooseRef} icon={AttachIcon} aria-label={chooseLabel(owner)} onClick={choose}>
          {chooseLabel()}
        </Button>
        {audio && (
          <Button icon={DeleteIcon} aria-label={t.audio.remove(owner)} onClick={remove}>
            {t.audio.remove()}
          </Button>
        )}
      </div>
    </div>
  )
}
