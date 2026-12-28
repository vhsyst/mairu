const LARGE = 'M60 20C95 -8 150 2 165 45C176 78 215 80 205 125C196 168 140 172 110 150C78 128 30 140 14 100C2 68 30 44 60 20Z'
const SMALL = 'M20 30C45 0 95 8 110 40C124 70 100 104 64 100C28 98 0 62 20 30Z'

/**
 * As manchas da vaquinha, atrás do conteúdo de um bloco de destaque com `isolate`. Use `corners` quando o
 * conteúdo fica no centro.
 */
export function Spots({ place = 'scattered' }: { place?: 'scattered' | 'corners' }) {
  return (
    <svg
      viewBox="0 0 610 340"
      preserveAspectRatio={place === 'corners' ? 'none' : 'xMaxYMid slice'}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full fill-spot"
    >
      {/* A posição fica no grupo: a animação substituiria o `transform` do desenho. */}
      <g transform="translate(455 -70) scale(1.15)">
        <path d={LARGE} className="animate-drift" />
      </g>
      {place === 'scattered' && (
        <g transform="translate(250 15) scale(0.8)">
          <path d={SMALL} className="animate-drift-back" />
        </g>
      )}
      <g transform={place === 'corners' ? 'translate(-40 225)' : 'translate(190 235)'}>
        <path d={LARGE} className="animate-drift" />
      </g>
      <g transform="translate(560 210) scale(1.1)">
        <path d={SMALL} className="animate-drift-back" />
      </g>
    </svg>
  )
}
