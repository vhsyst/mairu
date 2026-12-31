import type { Theme } from '../../../shared/ipc'
import darkPreview from '../../assets/theme-dark.svg'
import lightPreview from '../../assets/theme-light.svg'
import systemPreview from '../../assets/theme-system.svg'
import { Card } from '../../components/Card'
import { useTexts } from '../../components/language-store'
import { ProblemsCard } from '../problems/ProblemsCard'
import { BackupCard } from './BackupCard'
import { LanguageCard } from './LanguageCard'
import { ThemeAlert } from './ThemeAlert'
import { chooseTheme, useTheme } from './theme-store'

const OPTIONS: { theme: Theme; preview: string }[] = [
  { theme: 'light', preview: lightPreview },
  { theme: 'dark', preview: darkPreview },
  { theme: 'system', preview: systemPreview },
]

/** Com `showProblems`, abre já nos arquivos com problema. */
export function SettingsScreen({ showProblems = false }: { showProblems?: boolean }) {
  const t = useTexts()
  const current = useTheme((state) => state.theme)
  return (
    <>
      <h1 className="flex min-h-14 items-center pb-2">{t.settings.title}</h1>
      <Card aria-labelledby="appearance-title" className="animate-rise flex max-w-215 flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h2 id="appearance-title">{t.settings.appearance}</h2>
          <p className="text-ink-2">{t.settings.appearanceDescription}</p>
        </div>
        <fieldset className="grid min-w-0 gap-4 sm:grid-cols-3">
          <legend className="sr-only">{t.settings.theme}</legend>
          {OPTIONS.map(({ theme, preview }) => (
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
                {t.settings.themes[theme]}
              </span>
            </label>
          ))}
        </fieldset>
        <ThemeAlert />
      </Card>
      <LanguageCard />
      <BackupCard />
      <ProblemsCard focused={showProblems} />
    </>
  )
}
