import type { LanguageChoice } from '../../../shared/ipc'
import { AlertMessage } from '../../components/AlertMessage'
import { Card } from '../../components/Card'
import { chooseLanguage, useLanguage, useTexts } from '../../components/language-store'

/** Cada idioma no próprio nome, para ser achado por quem não entende o atual. */
const LANGUAGES: { choice: LanguageChoice; name?: string }[] = [
  { choice: 'system' },
  { choice: 'pt-BR', name: 'Português (Brasil)' },
  { choice: 'en', name: 'English' },
  { choice: 'es', name: 'Español' },
  { choice: 'ja', name: '日本語' },
]

/** O idioma da interface, que não tem relação com o idioma estudado (RN-57). */
export function LanguageCard() {
  const t = useTexts()
  const { choice: current, failed } = useLanguage()
  return (
    <Card aria-labelledby="language-title" className="animate-rise flex max-w-215 flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h2 id="language-title">{t.settings.language}</h2>
        <p className="text-ink-2">{t.settings.languageDescription}</p>
      </div>
      <fieldset className="flex min-w-0 flex-wrap gap-3">
        <legend className="sr-only">{t.settings.language}</legend>
        {LANGUAGES.map(({ choice, name }) => (
          <label
            key={choice}
            lang={name && choice}
            className="relative flex h-12 cursor-pointer items-center rounded-control bg-soft px-5 font-semibold transition-colors duration-200 has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus)"
          >
            <input
              type="radio"
              name="language"
              value={choice}
              checked={choice === current}
              onChange={() => void chooseLanguage(choice)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {name ?? t.settings.systemLanguage}
          </label>
        ))}
      </fieldset>
      <AlertMessage>{failed && t.settings.languageNotSaved}</AlertMessage>
    </Card>
  )
}
