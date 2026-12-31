import { type FormEvent, useState } from 'react'
import { Button } from '../../components/Button'
import { AddIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { TextArea } from '../../components/TextField'
import { splitText } from './split-text'

/** Cola um texto inteiro e o divide em partes, que ainda podem ser editadas (RF-08). */
export function SplitTextForm({ onSplit, onCancel }: { onSplit: (parts: string[]) => void; onCancel: () => void }) {
  const t = useTexts()
  const [text, setText] = useState('')
  const parts = splitText(text)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (parts.length > 0) onSplit(parts)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" aria-labelledby="split-text-title">
      <h2 id="split-text-title">{t.editor.split}</h2>
      <TextArea
        label={t.editor.splitText}
        autoFocus
        rows={8}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p role="status" className="text-caption text-ink-2">
        {parts.length === 0 ? t.editor.splitHint : t.editor.splitResult(parts.length)}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" icon={AddIcon} disabled={parts.length === 0}>
          {t.editor.splitConfirm}
        </Button>
        <Button onClick={onCancel}>{t.common.cancel}</Button>
      </div>
    </form>
  )
}
