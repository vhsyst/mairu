import { isWebLink } from '../../domain/links/web-link'

/** Abre no navegador do sistema (RN-44). O app não baixa nem mostra o conteúdo. */
export async function openLink(
  deps: { openInBrowser: (url: string) => Promise<void> },
  link: string,
): Promise<void> {
  if (!isWebLink(link)) throw new Error('Só links http e https podem ser abertos')
  await deps.openInBrowser(new URL(link).href)
}
