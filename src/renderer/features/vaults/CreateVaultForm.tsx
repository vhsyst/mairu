import { type FormEvent, useState } from 'react'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { AddIcon, OpenFolderIcon } from '../../components/icons'
import { useTexts } from '../../components/language-store'
import { TextField } from '../../components/TextField'

export function CreateVaultForm({ onCancel }: { onCancel: () => void }) {
  const t = useTexts()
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
    if (name.trim() === '') return setMessage(t.vaults.refusals['empty-name'])
    if (folder === null) return setMessage(t.vaults.folderRequired)
    setSaving(true)
    try {
      const result = await window.mairu.vaults.create(name)
      if (result.status === 'refused') setMessage(t.vaults.refusals[result.reason])
      else onCancel()
    } catch {
      setMessage(t.vaults.createError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" aria-labelledby="create-vault-title">
      <h2 id="create-vault-title">
        {t.vaults.newTitle}
      </h2>
      <TextField
        label={t.common.name}
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder={t.vaults.namePlaceholder}
        aria-invalid={message !== '' && name.trim() === ''}
      />
      <div className="flex flex-col items-start gap-2">
        <Button icon={OpenFolderIcon} onClick={chooseFolder}>
          {t.vaults.chooseFolder}
        </Button>
        <p className="text-caption wrap-anywhere text-ink-2">
          {folder ?? t.vaults.folderHint}
        </p>
      </div>
      <AlertMessage>{message}</AlertMessage>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" icon={AddIcon} loading={saving}>
          {t.common.create}
        </Button>
        <Button onClick={onCancel}>{t.common.cancel}</Button>
      </div>
    </form>
  )
}
