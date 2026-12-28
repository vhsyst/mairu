/** Um endereço completo da web. Os outros tipos, como `file:`, poderiam abrir algo no computador. */
export function isWebLink(value: string): boolean {
  return /^https?:\/\/[^\s\p{Cc}]+$/iu.test(value) && URL.canParse(value)
}
