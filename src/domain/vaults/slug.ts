const MAX_LENGTH = 40

/** Nome de pasta ou arquivo válido em qualquer sistema (RNF-16). Vazio se não sobrar letra nem número. */
export function createSlug(title: string): string {
  return title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '')
    .slice(0, MAX_LENGTH)
    .replace(/-$/, '')
}
