import type { AddAudioResult, AudioFilesPort, VaultIndexPort } from '../ports'

/** O que fazer com o áudio de um card, história ou parte ao salvar. `source` é o arquivo escolhido pelo usuário. */
export type AudioChange = { type: 'keep' } | { type: 'remove' } | { type: 'replace'; source: string }

type PreparedAudio = { status: 'ready'; path: string | null; isNew: boolean } | Exclude<AddAudioResult, { status: 'added' }>

/** Copia o áudio novo, se houver, e diz qual caminho gravar no item. */
export async function prepareAudio(
  audio: Pick<AudioFilesPort, 'add'>,
  change: AudioChange,
  current: string | null,
): Promise<PreparedAudio> {
  if (change.type === 'keep') return { status: 'ready', path: current, isNew: false }
  if (change.type === 'remove') return { status: 'ready', path: null, isNew: false }
  const added = await audio.add(change.source)
  return added.status === 'added' ? { status: 'ready', path: added.path, isNew: added.isNew } : added
}

export interface ReleaseAudioDeps {
  audio: Pick<AudioFilesPort, 'trash'>
  index: Pick<VaultIndexPort, 'usesAudio' | 'problems'>
  /** Lê o que mudou por fora. `false` se o vault deixou de estar aberto. */
  sync: () => Promise<boolean>
}

const MAY_USE_AUDIO = /^(stories|decks)(\/|$)/

/**
 * Manda para a lixeira os áudios que nenhum item usa mais. Na dúvida, eles ficam: um arquivo que não
 * pôde ser lido pode usá-los. Uma falha aqui não desfaz a ação, porque só sobra um arquivo sem uso.
 */
export async function releaseAudios(deps: ReleaseAudioDeps, paths: readonly (string | null)[]): Promise<void> {
  const candidates = new Set(paths.filter((path) => path !== null))
  if (candidates.size === 0) return
  try {
    if (!(await deps.sync())) return
    // Os itens com id repetido foram lidos, e `usesAudio` os considera.
    const unread = deps.index.problems().some(({ path, reason }) => reason !== 'duplicate-id' && MAY_USE_AUDIO.test(path))
    if (unread) return
    for (const path of candidates) if (!deps.index.usesAudio(path)) await deps.audio.trash(path)
  } catch (error) {
    console.error('Falha ao excluir um áudio sem uso:', error)
  }
}
