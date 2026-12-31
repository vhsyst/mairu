import { findMatches, parseSearch, type TextRange } from '../../domain/search/search-query'

/** Onde as palavras procuradas estão em um texto que a tela mostra, para destacá-las ao abrir um resultado. */
export const locateInText = (input: string, text: string): TextRange[] => findMatches(text, parseSearch(input))
