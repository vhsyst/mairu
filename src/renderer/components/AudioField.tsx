import { useRef } from 'react'
import { type AudioDraft, audioNameOf } from './audio-change'
import { Button } from './Button'

/**
 * Escolhe, troca ou remove o áudio de um item, que só é copiado ao salvar. Com mais de um na mesma tela,
 * `owner` completa os nomes, como em "Escolher áudio da parte 2".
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
  const chooseRef = useRef<HTMLButtonElement>(null)
  const audio = audioNameOf(draft, current)
  const suffix = owner ? ` ${owner}` : ''
  const chooseLabel = audio ? 'Trocar áudio' : 'Escolher áudio'

  async function choose() {
    try {
      const result = await window.mairu.audio.choose()
      if (result) onChange(result)
    } catch {
      onError('Não foi possível escolher o áudio.')
    }
  }

  function remove() {
    onChange(null)
    // O botão que tinha o foco sai da tela.
    chooseRef.current?.focus()
  }

  return (
    <div role="group" aria-label={`Áudio${suffix}`} className="flex flex-col items-start gap-2">
      <p className="text-caption break-all text-ink-2">{audio ? `Áudio: ${audio}` : 'Sem áudio (opcional)'}</p>
      <div className="flex flex-wrap gap-3">
        <Button ref={chooseRef} aria-label={chooseLabel + suffix} onClick={choose}>
          {chooseLabel}
        </Button>
        {audio && (
          <Button aria-label={`Remover áudio${suffix}`} onClick={remove}>
            Remover áudio
          </Button>
        )}
      </div>
    </div>
  )
}
