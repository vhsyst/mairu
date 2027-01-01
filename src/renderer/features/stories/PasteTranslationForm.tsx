import { type FormEvent, useState } from 'react'
import { Button } from '../../components/Button'
import { CheckIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { TextArea } from '../../components/TextField'
import { matchTranslations } from './match-translations'

/** Cola a tradução inteira e mostra com que parte cada trecho fica, antes de aplicar. */
export function PasteTranslationForm({
  parts,
  onApply,
  onCancel,
}: {
  parts: readonly { text: string; translation: string }[]
  /** Uma tradução para cada parte, na ordem. Podem faltar as últimas. */
  onApply: (translations: string[]) => void
  onCancel: () => void
}) {
  const t = useTexts()
  const [text, setText] = useState('')
  const matches = matchTranslations(parts, text)
  const translations = matches.flatMap(({ translation }) => (translation === null ? [] : [translation]))
  const tooMany = translations.length > parts.length
  const replaced = matches.filter(({ replaces }) => replaces).length

  function submit(event: FormEvent) {
    event.preventDefault()
    if (translations.length > 0 && !tooMany) onApply(translations)
  }

  function describe(): string {
    if (translations.length === 0) return t.editor.pasteHint
    if (tooMany) return t.editor.pasteTooMany(translations.length, parts.length)
    return [t.editor.pasteResult(translations.length, parts.length), replaced > 0 && t.editor.pasteReplaces(replaced)]
      .filter(Boolean)
      .join(' ')
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" aria-labelledby="paste-translation-title">
      <h2 id="paste-translation-title">{t.editor.pasteTranslation}</h2>
      <TextArea
        label={t.editor.wholeTranslation}
        autoFocus
        rows={6}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p role="status" className="text-caption text-ink-2">
        {describe()}
      </p>
      {translations.length > 0 && (
        <ol
          aria-label={t.editor.pastePreview}
          tabIndex={0}
          className="flex max-h-[min(20rem,35vh)] flex-col gap-2 overflow-y-auto rounded-note p-1"
        >
          {matches.map(({ text, translation }, index) => {
            const matched = text !== null && translation !== null
            return (
              <li
                key={index}
                className={`grid gap-x-4 gap-y-1 rounded-tile px-3 py-2.5 text-sm sm:grid-cols-2 ${matched ? 'bg-soft' : 'border-[1.5px] border-dashed border-line-strong'}`}
              >
                <span className="text-caption font-semibold text-ink-2 sm:col-span-2">
                  {text === null ? t.editor.noPart : t.reading.part(index + 1)}
                </span>
                {text !== null && <span className="line-clamp-2 break-words">{text.trim() || t.editor.noText}</span>}
                <span className="line-clamp-2 break-words text-ink-2">{translation ?? t.editor.noMatch}</span>
              </li>
            )
          })}
        </ol>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" icon={CheckIcon} disabled={translations.length === 0 || tooMany}>
          {t.editor.pasteConfirm}
        </Button>
        <Button onClick={onCancel}>{t.common.cancel}</Button>
      </div>
    </form>
  )
}
