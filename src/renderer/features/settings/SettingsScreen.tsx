import type { Theme } from '../../../shared/ipc'
import darkPreview from '../../assets/theme-dark.svg'
import lightPreview from '../../assets/theme-light.svg'
import systemPreview from '../../assets/theme-system.svg'
import { Card } from '../../components/Card'
import { ProblemsCard } from '../problems/ProblemsCard'
import { BackupCard } from './BackupCard'
import { ThemeAlert } from './ThemeAlert'
import { chooseTheme, useTheme } from './theme-store'

const OPTIONS: { theme: Theme; name: string; preview: string }[] = [
  { theme: 'light', name: 'Claro', preview: lightPreview },
  { theme: 'dark', name: 'Escuro', preview: darkPreview },
  { theme: 'system', name: 'Igual ao sistema', preview: systemPreview },
]

/** Com `showProblems`, abre já nos arquivos com problema. */
export function SettingsScreen({ showProblems = false }: { showProblems?: boolean }) {
  const current = useTheme((state) => state.theme)
  return (
    <>
      <h1>Ajustes</h1>
      <Card aria-labelledby="appearance-title" className="animate-rise flex max-w-215 flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="appearance-title">Aparência</h2>
          <p className="text-ink-2">A escolha vale para todos os vaults e continua ao reabrir o app.</p>
        </div>
        <fieldset className="grid min-w-0 gap-4 sm:grid-cols-3">
          <legend className="sr-only">Tema</legend>
          {OPTIONS.map(({ theme, name, preview }) => (
            <label
              key={theme}
              className="group relative grid cursor-pointer grid-cols-[7.5rem_1fr] items-center gap-3 font-semibold sm:grid-cols-1"
            >
              <input
                type="radio"
                name="theme"
                value={theme}
                checked={theme === current}
                onChange={() => void chooseTheme(theme)}
                className="absolute inset-0 z-1 cursor-pointer opacity-0"
              />
              <img
                src={preview}
                alt=""
                className="aspect-16/11 w-full rounded-note object-cover outline-[1.5px] outline-line-strong transition-[translate,outline-color] duration-360 ease-smooth group-hover:-translate-y-0.75 group-has-checked:outline-3 group-has-checked:outline-offset-3 group-has-checked:outline-accent group-has-focus-visible:outline-3 group-has-focus-visible:outline-offset-3 group-has-focus-visible:outline-(--focus)"
              />
              <span className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid size-5.5 shrink-0 place-items-center rounded-full border-2 border-line-strong group-has-checked:border-accent"
                >
                  <span className="hidden size-2.5 rounded-full bg-accent group-has-checked:block" />
                </span>
                {name}
              </span>
            </label>
          ))}
        </fieldset>
        <ThemeAlert />
      </Card>
      <BackupCard />
      <ProblemsCard focused={showProblems} />
    </>
  )
}
