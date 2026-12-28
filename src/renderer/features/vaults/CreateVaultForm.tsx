import { type FormEvent, useState } from 'react'
import { Button } from '../../components/Button'
import { REFUSAL_MESSAGES } from './messages'

export function CreateVaultForm({ onCancel }: { onCancel: () => void }) {
  const [name, setName] = useState('')
  const [folder, setFolder] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function chooseFolder() {
    const chosen = await window.mairu.vaults.chooseNewFolder()
    if (chosen === null) return
    setFolder(chosen)
    setMessage('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() === '') return setMessage(REFUSAL_MESSAGES['empty-name'])
    if (folder === null) return setMessage('Escolha a pasta do vault.')
    setSaving(true)
    try {
      const result = await window.mairu.vaults.create(name)
      if (result.status === 'refused') setMessage(REFUSAL_MESSAGES[result.reason])
      else onCancel()
    } catch {
      setMessage('Não foi possível criar o vault nesta pasta. Confira se você pode gravar nela.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" aria-labelledby="create-vault-title">
      <h2 id="create-vault-title" className="text-xl font-semibold">
        Novo vault
      </h2>
      <label className="flex flex-col gap-1">
        Nome
        <input
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Inglês"
          className="rounded border border-stone-500 bg-white px-3 py-2 placeholder:text-stone-600"
        />
      </label>
      <div className="flex flex-col items-start gap-2">
        <Button onClick={chooseFolder}>Escolher pasta</Button>
        <p className="text-sm break-all text-stone-600">
          {folder ?? 'Os arquivos ficam direto na pasta escolhida, que precisa estar vazia.'}
        </p>
      </div>
      <p role="alert" className="text-red-800 empty:hidden">
        {message}
      </p>
      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={saving}>
          Criar
        </Button>
        <Button onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  )
}
