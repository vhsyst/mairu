import { type FormEvent, useState } from 'react'
import { Button } from '../../components/Button'
import { TextArea } from '../../components/TextField'
import { countParts } from './messages'
import { splitText } from './split-text'

/** Cola um texto inteiro e o divide em partes, que ainda podem ser editadas (RF-08). */
export function SplitTextForm({ onSplit, onCancel }: { onSplit: (parts: string[]) => void; onCancel: () => void }) {
  const [text, setText] = useState('')
  const parts = splitText(text)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (parts.length > 0) onSplit(parts)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" aria-labelledby="split-text-title">
      <h2 id="split-text-title">Dividir um texto</h2>
      <TextArea
        label="Texto inteiro"
        autoFocus
        rows={8}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p role="status" className="text-caption text-ink-2">
        {parts.length === 0 ? 'Cada linha em branco começa uma parte nova.' : `Vai virar ${countParts(parts.length)}.`}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" disabled={parts.length === 0}>
          Adicionar ao fim
        </Button>
        <Button onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  )
}
