import {
  type CSSProperties,
  type KeyboardEvent,
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import type { Clip } from '../../shared/ipc'
import {
  audioUrl,
  claimPlayback,
  formatPlaybackTime,
  playableRange,
  PLAYBACK_RATES,
  registerPlayer,
  usePlaybackRate,
} from './audio-playback'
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

/** Perto do fim do trecho, tocar recomeça dele, em vez de soltar só um estalo. */
const END_MARGIN = 0.05

export interface PlayerHandle {
  /** O ponto em que o áudio está, em segundos. */
  time(): number
  /** Toca só um pedaço e para no fim dele. */
  playRange(range: Clip): void
}

/**
 * Toca um áudio do vault. `label` completa o nome dos controles, como em "Tocar áudio do card 1".
 * Com `clip`, mostra e toca só o trecho, a não ser que ele passe do fim do arquivo (RN-70).
 * Se `path` puder mudar, use-o também como `key`.
 */
export function AudioPlayer({
  path,
  label,
  clip = null,
  tone = 'soft',
  ref,
  onDuration,
}: {
  path: string
  label: string
  clip?: Clip | null
  tone?: keyof typeof TONES
  ref?: Ref<PlayerHandle>
  /** Chamada quando a duração do arquivo é conhecida. */
  onDuration?: (seconds: number) => void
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
  /** O fim do pedaço pedido por `playRange`, até pausar ou escolher outro ponto. */
  const rangeEndRef = useRef<number | null>(null)

  const range = playableRange(clip, duration)
  // As contas com décimos deixam sobras, e 3 s apareceriam como 0:02.
  const length = roundToMs(range.end - range.start)
  const elapsed = Math.min(Math.max(roundToMs(time - range.start), 0), length)

  /** Para no fim do trecho. O áudio inteiro para sozinho. */
  const followTime = useEffectEvent((audio: HTMLAudioElement) => {
    setTime(audio.currentTime)
    const end = rangeEndRef.current ?? (range.end < duration ? range.end : null)
    if (end !== null && !audio.paused && audio.currentTime >= end) audio.pause()
  })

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

  // O `timeupdate` chega só quatro vezes por segundo: a barra avançaria aos saltos, e o trecho passaria
  // do fim. Com a janela oculta, só ele continua.
  useEffect(() => {
    if (!playing) return
    let frame = requestAnimationFrame(function follow() {
      if (audioRef.current) followTime(audioRef.current)
      frame = requestAnimationFrame(follow)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])

  async function togglePlay() {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) return audio.pause()
    await play(audio)
  }

  async function play(audio: HTMLAudioElement) {
    // O arquivo pode ter voltado, por exemplo com um `git pull`. O Chromium guarda a falha de cada
    // endereço, então só um endereço novo o faz pedir o arquivo de novo.
    if (audio.error) audio.src = `${audioUrl(path)}?retry=${Date.now()}`
    setFailed(false)
    try {
      if (clip) await moveIntoClip(audio, clip)
      await audio.play()
    } catch (error) {
      // Pausar antes de o som começar também rejeita o `play`.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true)
    }
  }

  const restart = useEffectEvent((audio: HTMLAudioElement) => {
    rangeEndRef.current = null
    audio.currentTime = range.start
    setTime(range.start)
    if (audio.paused) void play(audio)
  })
  useEffect(() => {
    const audio = audioRef.current
    return audio ? registerPlayer(audio, () => restart(audio)) : undefined
  }, [])

  useImperativeHandle(ref, () => ({
    time: () => audioRef.current?.currentTime ?? 0,
    playRange({ start, end }) {
      const audio = audioRef.current
      if (!audio) return
      rangeEndRef.current = end
      audio.currentTime = start
      setTime(start)
      if (audio.paused) void play(audio)
    },
  }))

  /** `seconds` conta a partir do início do trecho. */
  function seek(seconds: number) {
    const audio = audioRef.current
    if (!audio) return
    rangeEndRef.current = null
    audio.currentTime = range.start + Math.min(Math.max(seconds, 0), length)
    setTime(audio.currentTime)
  }

  // O passo da barra é fino, para o mouse. Pelo teclado, ele quase não sairia do lugar.
  function seekWithArrows(event: KeyboardEvent) {
    const step = ARROWS[event.key]
    if (!step || !audioRef.current) return
    event.preventDefault()
    seek(Math.max(audioRef.current.currentTime - range.start, 0) + step)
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
        onPause={() => {
          rangeEndRef.current = null
          setPlaying(false)
        }}
        onDurationChange={({ currentTarget }) => {
          const seconds = Number.isFinite(currentTarget.duration) ? currentTarget.duration : 0
          setDuration(seconds)
          onDuration?.(seconds)
        }}
        onTimeUpdate={(event) => followTime(event.currentTarget)}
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
          aria-valuetext={t.audio.time(formatPlaybackTime(elapsed), formatPlaybackTime(length))}
          min={0}
          max={length}
          step={0.1}
          value={elapsed}
          disabled={duration === 0}
          onChange={(event) => seek(Number(event.target.value))}
          onKeyDown={seekWithArrows}
          style={{ '--played': `${duration > 0 ? (elapsed / length) * 100 : 0}%` } as CSSProperties}
          className="player-track min-w-10 flex-1"
        />
        <span className="shrink-0 text-caption font-medium tabular-nums">
          {formatPlaybackTime(elapsed)} / {duration > 0 ? formatPlaybackTime(length) : '–:––'}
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

const roundToMs = (seconds: number) => Math.round(seconds * 1000) / 1000

/** Leva ao início do trecho, se o ponto atual estiver fora dele. Espera a duração, que diz se ele vale. */
async function moveIntoClip(audio: HTMLAudioElement, clip: Clip): Promise<void> {
  if (audio.readyState < HTMLMediaElement.HAVE_METADATA) await loadMetadata(audio)
  const { start, end } = playableRange(clip, audio.duration)
  if (audio.currentTime < start || audio.currentTime >= end - END_MARGIN) audio.currentTime = start
}

function loadMetadata(audio: HTMLAudioElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const finished = new AbortController()
    const settle = (action: () => void) => () => {
      finished.abort()
      action()
    }
    const options = { signal: finished.signal }
    audio.addEventListener('loadedmetadata', settle(resolve), options)
    audio.addEventListener('error', settle(() => reject(new Error('The audio cannot be read'))), options)
    audio.preload = 'metadata'
  })
}
