/** Divide um texto colado em partes, pelas linhas em branco (RF-08). */
export function splitText(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n(?:[^\S\n]*\n)+/)
    .map((part) => part.trim())
    .filter((part) => part !== '')
}
