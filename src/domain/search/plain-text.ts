/** O texto de um Markdown sem as marcas, como ele aparece na tela. Serve à busca, e não para gravar. */
export function plainText(markdown: string): string {
  let text = markdown
    // Cercas de código e linhas de separação.
    .replace(/^ {0,3}(?:```|~~~).*$/gm, '')
    .replace(/^ {0,3}(?:(?:\* *){3,}|(?:- *){3,}|(?:_ *){3,})$/gm, '')
    // Títulos, citações e itens de lista.
    .replace(/^[ \t]*(?:(?:#{1,6}|>|[-*+]|\d{1,9}[.)])[ \t]+)+/gm, '')
    // As imagens não aparecem na tela.
    .replace(/!\[[^\]\n]*\]\([^)\n]*\)/g, '')
    .replace(/\[([^\]\n]*)\]\([^)\n]*\)/g, '$1')
    .replace(/<(https?:\/\/[^>\s]+)>/g, '$1')
  // Duas vezes, para um itálico dentro de um negrito.
  for (let pass = 0; pass < 2; pass++)
    text = text
      .replace(/(?<!\\)(\*{1,3}|~~|`{1,2})(?=\S)([^\n]+?)(?<=[^\s\\])\1/g, '$2')
      // Um `_` no meio de uma palavra é só um sublinhado.
      .replace(/(?<![\p{L}\p{N}\\])(_{1,3})(?=\S)([^\n]+?)(?<=[^\s\\])\1(?![\p{L}\p{N}])/gu, '$2')
  return text.replace(/\\([!-/:-@[-`{-~])/g, '$1')
}
