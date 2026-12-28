import { VaultFileError } from './vault-file-error'

const decoder = new TextDecoder('utf-8', { fatal: true })
// `=======` sozinho não conta: em Markdown, ele sublinha um título.
const CONFLICT_MARKER = /^(?:<{7}|\|{7}|>{7})(?: |$)/m

/** Texto do arquivo, sem BOM e com quebras LF. Recusa o que não pode ser editado com segurança. */
export function decodeText(bytes: Uint8Array): string {
  let text: string
  try {
    text = decoder.decode(bytes)
  } catch {
    // Salvar trocaria os bytes desconhecidos por outros.
    throw new VaultFileError('invalid-encoding')
  }
  const normalized = text.replaceAll('\r\n', '\n')
  if (CONFLICT_MARKER.test(normalized)) throw new VaultFileError('git-conflict')
  return normalized
}

/** Tira as linhas vazias em volta. O recuo da primeira linha fica, porque tem significado em Markdown. */
export function trimText(text: string): string {
  return text
    .replaceAll('\r\n', '\n')
    .replace(/^(?:[^\S\n]*\n)+/, '')
    .trimEnd()
}
