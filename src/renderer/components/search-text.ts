/** Sem maiúsculas nem acentos. O dakuten do japonês fica: `か` e `が` são letras diferentes. */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Se `text` contém o que foi procurado: "licao" acha "Lição" (RN-63). */
export const matchesSearch = (text: string, search: string) => normalize(text).includes(normalize(search.trim()))
