import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { ClipSource } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { formatPreciseTime } from '../../components/audio-playback'
import { AudioPlayer, type PlayerHandle } from '../../components/AudioPlayer'
import { Button } from '../../components/Button'
import { IconButton } from '../../components/IconButton'
import { AddIcon, DeleteIcon, LessIcon, PlayIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { SelectField } from '../../components/TextField'
import { type ClipDraft, clipOf, isClipValid, toMark } from './clip-draft'

const STEP = 0.1

/** Escolhe um áudio que já está no vault e marca de ouvido o trecho que o card toca (RN-68). */
export function ClipEditor({
  owner,
  cardAudio,
  draft,
  duration,
  ignored,
  unsavedFile,
  onChange,
  onDuration,
}: {
  owner: { type: 'card' | 'deck'; id: string }
  /** O áudio gravado no card, que pode não ser de nenhuma história ligada. */
  cardAudio: string | null
  draft: ClipDraft | null
  /** Zero até o áudio ser lido. */
  duration: number
  /** O card tem gravado um trecho que não vale (RN-70). */
  ignored: boolean
  /** O áudio do card é um arquivo que ainda não foi copiado para o vault. */
  unsavedFile: boolean
  onChange: (draft: ClipDraft) => void
  onDuration: (seconds: number) => void
}) {
  const t = useTexts()
  const sectionRef = useRef<HTMLElement>(null)
  const playerRef = useRef<PlayerHandle>(null)
  const [sources, setSources] = useState<ClipSource[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useEffectEvent(() => window.mairu.cards.listClipSources(owner))
  useEffect(() => {
    let active = true
    load().then(
      (found) => active && setSources(found),
      () => active && setFailed(true),
    )
    return () => {
      active = false
    }
  }, [])

  if (failed) return <AlertMessage>{t.clip.loadError}</AlertMessage>
  if (!sources) return null

  const options = sources.map(({ path, storyTitle, part }) => ({
    value: path,
    name: part === null ? t.clip.ofStory(storyTitle) : t.clip.ofPart(storyTitle, part + 1),
  }))
  if (cardAudio && !sources.some(({ path }) => path === cardAudio)) {
    options.unshift({ value: cardAudio, name: t.clip.ofCard })
  }
  if (!draft) options.unshift({ value: '', name: t.clip.choose })

  const clip = draft && clipOf(draft, duration)
  const valid = clip !== null && isClipValid(clip, duration)
  const precise = (seconds: number) => formatPreciseTime(seconds, t.format.decimalMark)
  const hasSources = options.some(({ value }) => value !== '')

  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={t.clip.title} className="outline-none flex flex-col gap-4 rounded-note bg-soft p-4">
      {unsavedFile && <p>{t.clip.saveFirst}</p>}
      {!hasSources && !unsavedFile && <p>{t.clip.nothing}</p>}
      {hasSources && (
        <SelectField
          label={t.clip.source}
          options={options}
          value={draft?.path ?? ''}
          onChange={(path) => path !== '' && onChange({ path, start: null, end: null })}
        />
      )}
      {draft && (
        <>
          <AudioPlayer
            key={draft.path}
            ref={playerRef}
            path={draft.path}
            label={t.clip.player}
            tone="surface"
            onDuration={onDuration}
          />
          <p className="text-caption text-ink-2">{t.clip.hint}</p>
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2">
            <Mark
              name={t.clip.start}
              time={draft.start === null ? t.clip.atStart : precise(draft.start)}
              mark={t.clip.markStart}
              earlier={t.clip.startEarlier}
              later={t.clip.startLater}
              disabled={duration === 0}
              onMark={() => onChange({ ...draft, start: toMark(playerRef.current?.time() ?? 0, duration) })}
              onMove={(step) => onChange({ ...draft, start: toMark((draft.start ?? 0) + step, duration) })}
            />
            <Mark
              name={t.clip.end}
              time={draft.end === null ? t.clip.atEnd : precise(draft.end)}
              mark={t.clip.markEnd}
              earlier={t.clip.endEarlier}
              later={t.clip.endLater}
              disabled={duration === 0}
              onMark={() => onChange({ ...draft, end: toMark(playerRef.current?.time() ?? 0, duration) })}
              onMove={(step) => onChange({ ...draft, end: toMark((draft.end ?? duration) + step, duration) })}
            />
          </div>
          <AlertMessage>
            {ignored ? t.clip.ignored : clip && !valid && t.decks.refusals['invalid-clip']}
          </AlertMessage>
          <div className="flex flex-wrap gap-2">
            <Button
              icon={PlayIcon}
              disabled={!valid || duration === 0}
              onClick={() => clip && playerRef.current?.playRange(clip)}
            >
              {t.clip.listen}
            </Button>
            {(clip || ignored) && (
              <Button
                variant="quiet"
                icon={DeleteIcon}
                onClick={() => {
                  onChange({ ...draft, start: null, end: null })
                  // O botão sai da tela com o trecho.
                  sectionRef.current?.focus({ preventScroll: true })
                }}
              >
                {t.clip.remove}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  )
}

/** Uma das pontas do trecho: marcar no ponto em que o áudio está e ajustar aos poucos. */
function Mark({
  name,
  time,
  mark,
  earlier,
  later,
  disabled,
  onMark,
  onMove,
}: {
  name: string
  time: string
  mark: string
  earlier: string
  later: string
  disabled: boolean
  onMark: () => void
  onMove: (step: number) => void
}) {
  return (
    <div role="group" aria-label={name} className="col-span-full grid grid-cols-subgrid items-center">
      <p>
        <span className="block text-caption text-ink-2">{name}</span>
        <span role="status" className="font-semibold tabular-nums">
          {time}
        </span>
      </p>
      <IconButton icon={LessIcon} label={earlier} disabled={disabled} onClick={() => onMove(-STEP)} />
      <IconButton icon={AddIcon} label={later} disabled={disabled} onClick={() => onMove(STEP)} />
      <Button disabled={disabled} onClick={onMark}>
        {mark}
      </Button>
    </div>
  )
}
