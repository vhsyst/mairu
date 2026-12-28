import { type FormEvent, useState } from 'react'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { TextField } from '../../components/TextField'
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
    <form onSubmit={submit} className="flex flex-col gap-5" aria-labelledby="create-vault-title">
      <h2 id="create-vault-title">
        Novo vault
      </h2>
      <TextField
        label="Nome"
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Ex.: Inglês"
        aria-invalid={message !== '' && name.trim() === ''}
      />
      <div className="flex flex-col items-start gap-2">
        <Button onClick={chooseFolder}>Escolher pasta</Button>
        <p className="text-caption break-all text-ink-2">
          {folder ?? 'Os arquivos ficam direto na pasta escolhida, que precisa estar vazia.'}
        </p>
      </div>
      <AlertMessage>{message}</AlertMessage>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" loading={saving}>
          Criar
        </Button>
        <Button onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  )
}
