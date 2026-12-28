import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { audioUrl, claimPlayback, formatPlaybackTime, PLAYBACK_RATES, usePlaybackRate } from './audio-playback'
import { Button } from './Button'

const ARROW_STEP = 1
const ARROWS: Record<string, number> = {
  ArrowLeft: -ARROW_STEP,
  ArrowDown: -ARROW_STEP,
  ArrowRight: ARROW_STEP,
  ArrowUp: ARROW_STEP,
}

/**
 * Toca um áudio do vault. `label` completa o nome dos controles, como em "Tocar áudio do card 1".
 * Se `path` puder mudar, use-o também como `key`.
 */
export function AudioPlayer({ path, label }: { path: string; label: string }) {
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

  async function togglePlay() {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) return audio.pause()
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
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={togglePlay} aria-label={`${playing ? 'Pausar' : 'Tocar'} ${label}`}>
          {playing ? 'Pausar' : 'Tocar'}
        </Button>
        <input
          type="range"
          aria-label={`Posição do ${label}`}
          aria-valuetext={`${formatPlaybackTime(time)} de ${formatPlaybackTime(duration)}`}
          min={0}
          max={duration}
          step={0.1}
          value={time}
          disabled={duration === 0}
          onChange={(event) => seek(Number(event.target.value))}
          onKeyDown={seekWithArrows}
          className="min-w-24 flex-1 accent-stone-900"
        />
        <span className="text-sm text-stone-600 tabular-nums">
          {formatPlaybackTime(time)} / {duration > 0 ? formatPlaybackTime(duration) : '–:––'}
        </span>
        <select
          aria-label={`Velocidade do ${label}`}
          value={rate}
          onChange={(event) => usePlaybackRate.setState({ rate: Number(event.target.value) })}
          className="rounded border border-stone-500 bg-white px-2 py-2"
        >
          {PLAYBACK_RATES.map((value) => (
            <option key={value} value={value}>
              {value.toLocaleString('pt-BR')}x
            </option>
          ))}
        </select>
      </div>
      <p role="alert" className="text-sm text-red-800 empty:hidden">
        {failed && 'Áudio não encontrado ou inválido.'}
      </p>
    </div>
  )
}
