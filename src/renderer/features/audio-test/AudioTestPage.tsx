import { useRef, useState } from 'react'

// Descartável: prova técnica da T-02. Sai na T-13, com o player de verdade.
const OUTSIDE_URL = 'media://vault/..%2Ffora.mp3'

function formatTime(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

export function AudioTestPage({ url }: { url: string }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [rate, setRate] = useState(1)
  const [message, setMessage] = useState('')

  function togglePlay() {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) audio.play().catch(() => setMessage('Não foi possível tocar o áudio.'))
    else audio.pause()
  }

  function seek(seconds: number) {
    if (audioRef.current) audioRef.current.currentTime = seconds
    setTime(seconds)
  }

  function changeRate(value: number) {
    if (audioRef.current) audioRef.current.playbackRate = value
    setRate(value)
  }

  function requestOutside() {
    setMessage('Pedindo um arquivo fora da pasta…')
    const probe = new Audio()
    probe.onerror = () => setMessage('Recusado: o arquivo de fora não abriu.')
    probe.onloadedmetadata = () => setMessage('FALHA: o arquivo de fora abriu.')
    probe.src = OUTSIDE_URL
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-6 text-stone-900">
      <h1 className="text-2xl font-semibold">Teste de áudio</h1>
      <audio
        ref={(audio) => {
          audioRef.current = audio
          if (audio) audio.preservesPitch = true
        }}
        src={url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onError={() => setMessage('Áudio não encontrado ou inválido.')}
      />
      <button type="button" onClick={togglePlay} className="rounded bg-stone-900 px-4 py-2 text-white">
        {playing ? 'Pausar' : 'Tocar'}
      </button>
      <label className="flex flex-col gap-1">
        Posição: {formatTime(time)} de {formatTime(duration)}
        <input
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={time}
          disabled={duration === 0}
          onChange={(event) => seek(Number(event.target.value))}
        />
      </label>
      <label className="flex flex-col gap-1">
        Velocidade: {rate.toLocaleString('pt-BR')}x
        <input
          type="range"
          min={0.5}
          max={2}
          step={0.25}
          value={rate}
          onChange={(event) => changeRate(Number(event.target.value))}
        />
      </label>
      <button type="button" onClick={requestOutside} className="rounded border border-stone-400 px-4 py-2">
        Pedir arquivo fora da pasta
      </button>
      <p role="status">{message}</p>
    </main>
  )
}
