import { type DragEvent, useId, useRef } from 'react'
import { flushSync } from 'react-dom'
import { type AudioDraft, audioNameOf } from './audio-change'
import { Button } from './Button'
import { useFileDrag } from './file-drag'
import { AttachIcon, AudioFileIcon, CheckIcon, DeleteIcon, type Icon, UploadIcon } from './icons'
import { useTexts } from './language-store'

/**
 * A área de soltar um áudio, que também abre a janela de escolha ao clicar. O arquivo só é copiado ao
 * salvar. Com mais de uma na mesma tela, `owner` completa os nomes, com `storyOwner` ou `partOwner` dos
 * textos.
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
  const zone = useId()
  const dragging = useFileDrag((state) => state.active)
  const over = useFileDrag((state) => state.zone === zone)
  const audio = audioNameOf(draft, current)

  /** Com e sem áudio, a área tem botões diferentes, e o que tinha o foco sai da tela. */
  function changeAndFocus(next: AudioDraft) {
    flushSync(() => onChange(next))
    chooseRef.current?.focus()
  }

  async function choose() {
    try {
      const result = await window.mairu.audio.choose()
      if (result) changeAndFocus(result)
    } catch {
      onError(t.audio.chooseError)
    }
  }

  async function drop(event: DragEvent) {
    const { files, types } = event.dataTransfer
    if (!types.includes('Files')) return
    const [file] = files
    if (!file) return onError(t.audio.chooseError)
    if (files.length > 1) return onError(t.audio.dropRefusals['many-files'])
    try {
      const result = await window.mairu.audio.drop(file)
      if (result.status === 'chosen') onChange(result.audio)
      else onError(t.audio.dropRefusals[result.reason])
    } catch {
      onError(t.audio.chooseError)
    }
  }

  return (
    <div
      role="group"
      aria-label={t.audio.group(owner)}
      data-drop-zone={zone}
      onDrop={drop}
      // A altura é a mesma com e sem áudio: soltar um arquivo não empurra o resto da tela.
      className={`group relative flex min-h-46 flex-col rounded-note text-center transition-colors duration-200 ${
        over || audio ? 'bg-soft' : 'has-[button:hover]:bg-soft'
      }`}
    >
      <DashedOutline tone={dragging ? 'text-accent' : 'text-line-strong'} strong={over} />
      {audio ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-2 py-4">
          <AudioBadge icon={over ? UploadIcon : CheckIcon} raised={over} />
          <p className="line-clamp-2 font-semibold break-all">{over ? t.audio.dropToReplace : t.audio.current(audio)}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button ref={chooseRef} icon={AttachIcon} aria-label={t.audio.replace(owner)} onClick={choose}>
              {t.audio.replace()}
            </Button>
            <Button variant="quiet" icon={DeleteIcon} aria-label={t.audio.remove(owner)} onClick={() => changeAndFocus(null)}>
              {t.audio.remove()}
            </Button>
          </div>
        </div>
      ) : (
        <button
          ref={chooseRef}
          type="button"
          aria-label={t.audio.choose(owner)}
          onClick={choose}
          className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-note p-5"
        >
          <AudioBadge icon={UploadIcon} raised={over} />
          {over ? (
            <span className="font-semibold">{t.audio.dropToAttach}</span>
          ) : (
            <span>
              <span className="block">{t.audio.dropHint}</span>
              <span className="block font-semibold text-accent group-hover:underline">{t.audio.clickHint}</span>
            </span>
          )}
          <span className="text-caption text-ink-2">{t.audio.formats}</span>
        </button>
      )}
    </div>
  )
}

/** O arquivo de áudio com um selo no canto. Ele sobe um pouco quando dá para soltar. */
function AudioBadge({ icon: BadgeIcon, raised }: { icon: Icon; raised: boolean }) {
  return (
    <span aria-hidden="true" className={`springy relative text-accent ${raised ? '-translate-y-1 scale-110' : ''}`}>
      <AudioFileIcon size={44} weight="light" />
      <span className="absolute -right-1.5 -bottom-0.5 grid size-5.5 place-items-center rounded-full bg-accent text-on-accent">
        <BadgeIcon size={13} weight="bold" />
      </span>
    </span>
  )
}

/** A borda tracejada do CSS não deixa escolher o tamanho dos traços. */
function DashedOutline({ tone, strong }: { tone: string; strong: boolean }) {
  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full transition-colors duration-200 ${tone}`}>
      <rect
        x="1"
        y="1"
        rx="11"
        fill="none"
        stroke="currentColor"
        strokeWidth={strong ? 2 : 1.5}
        strokeDasharray="8 7"
        className="h-[calc(100%-2px)] w-[calc(100%-2px)]"
      />
    </svg>
  )
}
