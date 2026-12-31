import { FolderOpen } from 'lucide-react'
import { useState } from 'react'
import { AlertMessage } from '../../components/AlertMessage'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { BACKUPS_FOLDER_ERROR } from '../vaults/messages'
import { useVaults } from '../vaults/vaults-store'
import { BackupAlert } from './BackupAlert'

const DATE = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' })

/** As cópias do vault aberto (RF-40, RN-87). */
export function BackupCard() {
  const lastAt = useVaults(({ state }) => state?.backup?.lastAt ?? null)
  const failure = useVaults(({ state }) => state?.backup?.failure ?? null)
  const [failed, setFailed] = useState(false)
  const openFolder = async () => setFailed(!(await window.mairu.vaults.openBackupsFolder('current')))

  return (
    <Card aria-labelledby="backup-title" className="animate-rise flex max-w-215 flex-col gap-6 [--order:1]">
      <div className="flex flex-col gap-1.5">
        <h2 id="backup-title">Cópias de segurança</h2>
        <p className="text-ink-2">
          Uma vez por dia, o app copia os textos e o histórico deste vault para outra pasta deste computador e guarda
          as 7 cópias mais recentes. Os áudios não entram.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p>
          <span className="block text-caption text-ink-2">Última cópia</span>
          <span className="font-semibold tabular-nums">{lastAt ? DATE.format(new Date(lastAt)) : failure === null ? 'Fazendo a primeira…' : 'Nenhuma ainda'}</span>
        </p>
        <Button icon={FolderOpen} onClick={() => void openFolder()}>
          Abrir pasta das cópias
        </Button>
      </div>
      <BackupAlert />
      <AlertMessage>{failed && BACKUPS_FOLDER_ERROR}</AlertMessage>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Como restaurar</h3>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-ink-2">
          <li>Copie a pasta da data que você quer para outro lugar, como Documentos.</li>
          <li>Se ainda tiver o vault antigo, copie a pasta “audio” dele para dentro da nova.</li>
          <li>No menu do vault, use “Abrir pasta” e escolha a pasta nova.</li>
        </ol>
      </div>
    </Card>
  )
}
