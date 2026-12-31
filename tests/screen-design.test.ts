import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const RENDERER = join(import.meta.dirname, '../src/renderer')
const ICONS = join('components', 'icons.ts')

/** Os cantos de `main.css`. `full` é das formas redondas: botão de ícone, etiqueta, player e progresso. */
const RADII = new Set([
  'full',
  ...[...readFileSync(join(RENDERER, 'main.css'), 'utf8').matchAll(/--radius-([a-z]+):/g)].map(([, name]) => name!),
])

/** Classes de canto que não vêm de `main.css`, como `rounded-md`, `rounded-[10px]` ou só `rounded`. */
function fixedRadiiIn(source: string): string[] {
  return [...source.matchAll(/(?<![\w-])rounded(?:-(?:[trblse]|[tb][lr]|[se][se]))?(?:-([^\s"'`}]+))?(?=[\s"'`}])/g)]
    .filter(([, name]) => !RADII.has(name ?? ''))
    .map(([found]) => found)
}

const files = readdirSync(RENDERER, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => ({ file, source: readFileSync(join(RENDERER, file), 'utf8') }))

it('F-02: finds a corner written straight into a component', () => {
  expect(fixedRadiiIn('"p-2 rounded-md sm:rounded-[10px] rounded-t-lg rounded"')).toEqual([
    'rounded-md',
    'rounded-[10px]',
    'rounded-t-lg',
    'rounded',
  ])
  expect(fixedRadiiIn('"rounded-card lg:rounded-control rounded-full"')).toEqual([])
})

it('F-02: every corner comes from main.css', () => {
  expect(files.length).toBeGreaterThan(60)
  expect(files.flatMap(({ file, source }) => fixedRadiiIn(source).map((found) => `${file}: ${found}`))).toEqual([])
})

it('F-02: only icons.ts imports an icon library, and it is Phosphor', () => {
  const importers = files.filter(({ source }) => /from '(lucide-react|@phosphor-icons\/[^']+)'/.test(source))
  expect(importers.map(({ file }) => file)).toEqual([ICONS])
  expect(importers[0]?.source).not.toContain('lucide')
})
