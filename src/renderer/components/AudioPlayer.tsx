import { type CSSProperties, type KeyboardEvent, useEffect, useEffectEvent, useRef, useState } from 'react'
import { audioUrl, claimPlayback, formatPlaybackTime, PLAYBACK_RATES, registerPlayer, usePlaybackRate } from './audio-playback'
import { AlertMessage } from './AlertMessage'
import { IconButton } from './IconButton'
import { PauseIcon, PlayIcon } from './icons'
import { useTexts } from './language-store'

const ARROW_STEP = 1
const ARROWS: Record<string, number> = {
  ArrowLeft: -ARROW_STEP,
  ArrowDown: -ARROW_STEP,
  ArrowRight: ARROW_STEP,
  ArrowUp: ARROW_STEP,
}

const TONES = {
  soft: { pill: 'bg-soft text-ink', button: 'accent', select: 'border-line-strong bg-surface hover:border-accent' },
  /** Sobre um card `soft`. */
  surface: { pill: 'bg-surface text-ink', button: 'accent', select: 'border-line-strong bg-surface hover:border-accent' },
  /** O bloco de destaque da tela. */
  inverse: {
    pill: 'bg-inverse text-on-inverse [--focus:var(--on-inverse)] [--track-played:var(--on-inverse)] [--track-rest:var(--line-inverse)] [--track-thumb:var(--inverse)]',
    button: 'inverse',
    select: 'border-line-inverse bg-inverse-2 hover:border-on-inverse',
  },
} as const

/**
 * Toca um áudio do vault. `label` completa o nome dos controles, como em "Tocar áudio do card 1".
 * Se `path` puder mudar, use-o também como `key`.
 */
export function AudioPlayer({
  path,
  label,
  tone = 'soft',
}: {
  path: string
  label: string
  tone?: keyof typeof TONES
}) {
  const t = useTexts()
  const { pill, button, select } = TONES[tone]
  const containerRef = useRef<HTMLDivElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [visible, setVisible] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [failed, setFailed] = useState(false)
  const rate = usePlaybackRate((state) => state.rate)

  // Uma lista longa não pode abrir todos os arquivos de uma vez.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      setVisible(true)
      observer.disconnect()
    })
    if (containerRef.current) observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.preservesPitch = true
    // O `load` volta para a velocidade padrão do elemento.
    audio.defaultPlaybackRate = rate
    audio.playbackRate = rate
  }, [rate])

  useEffect(() => {
    const audio = audioRef.current
    return () => audio?.pause()
  }, [])

  // O `timeupdate` chega só quatro vezes por segundo, e a barra avançaria aos saltos.
  useEffect(() => {
    if (!playing) return
    let frame = requestAnimationFrame(function follow() {
      if (audioRef.current) setTime(audioRef.current.currentTime)
      frame = requestAnimationFrame(follow)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])

  async function togglePlay() {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) await play(audio)
    else audio.pause()
  }

  async function play(audio: HTMLAudioElement) {
    // O arquivo pode ter voltado, por exemplo com um `git pull`. O Chromium guarda a falha de cada
    // endereço, então só um endereço novo o faz pedir o arquivo de novo.
    if (audio.error) audio.src = `${audioUrl(path)}?retry=${Date.now()}`
    setFailed(false)
    try {
      await audio.play()
    } catch (error) {
      // Pausar antes de o som começar também rejeita o `play`.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true)
    }
  }

  const restart = useEffectEvent((audio: HTMLAudioElement) => {
    audio.currentTime = 0
    setTime(0)
    if (audio.paused) void play(audio)
  })
  useEffect(() => {
    const audio = audioRef.current
    return audio ? registerPlayer(audio, () => restart(audio)) : undefined
  }, [])

  function seek(seconds: number) {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = Math.min(Math.max(seconds, 0), duration)
    setTime(audio.currentTime)
  }

  // O passo da barra é fino, para o mouse. Pelo teclado, ele quase não sairia do lugar.
  function seekWithArrows(event: KeyboardEvent) {
    const step = ARROWS[event.key]
    if (!step || !audioRef.current) return
    event.preventDefault()
    seek(audioRef.current.currentTime + step)
  }

  return (
    <div ref={containerRef} role="group" aria-label={label} className="flex flex-col gap-2">
      <audio
        ref={audioRef}
        src={audioUrl(path)}
        preload={visible ? 'metadata' : 'none'}
        onPlay={(event) => {
          claimPlayback(event.currentTarget)
          setPlaying(true)
        }}
        onPause={() => setPlaying(false)}
        onDurationChange={({ currentTarget: { duration } }) => setDuration(Number.isFinite(duration) ? duration : 0)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onError={() => {
          setPlaying(false)
          setFailed(true)
        }}
      />
      <div className={`flex items-center gap-2 rounded-full p-2 transition-colors duration-200 sm:gap-4 sm:pr-3 ${pill}`}>
        <IconButton
          icon={playing ? PauseIcon : PlayIcon}
          label={playing ? t.audio.pause(label) : t.audio.play(label)}
          tone={button}
          onClick={togglePlay}
        />
        <input
          type="range"
          aria-label={t.audio.seek(label)}
          aria-valuetext={t.audio.time(formatPlaybackTime(time), formatPlaybackTime(duration))}
          min={0}
          max={duration}
          step={0.1}
          value={time}
          disabled={duration === 0}
          onChange={(event) => seek(Number(event.target.value))}
          onKeyDown={seekWithArrows}
          style={{ '--played': `${duration > 0 ? (time / duration) * 100 : 0}%` } as CSSProperties}
          className="player-track min-w-10 flex-1"
        />
        <span className="shrink-0 text-caption font-medium tabular-nums">
          {formatPlaybackTime(time)} / {duration > 0 ? formatPlaybackTime(duration) : '–:––'}
        </span>
        <select
          aria-label={t.audio.speed(label)}
          value={rate}
          onChange={(event) => usePlaybackRate.setState({ rate: Number(event.target.value) })}
          className={`h-10 shrink-0 rounded-full border-[1.5px] px-2 text-caption font-semibold ${select}`}
        >
          {PLAYBACK_RATES.map((value) => (
            <option key={value} value={value}>
              {t.format.number(value)}x
            </option>
          ))}
        </select>
      </div>
      <AlertMessage>{failed && t.audio.playError}</AlertMessage>
    </div>
  )
}
