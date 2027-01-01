import { VaultFileError } from './vault-file-error'

const ID = /^[a-z0-9]{12}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/

export type Fields = Record<string, unknown>

function invalid(name: string): never {
  throw new VaultFileError('invalid-field', name)
}

export const isId = (value: unknown): value is string => typeof value === 'string' && ID.test(value)

/** Caminho relativo em `audio/`, com `/`, que não sai do vault em nenhum sistema. */
export function isAudioPath(value: string): boolean {
  return (
    value.startsWith('audio/') &&
    // Aspas fechariam o atributo no marcador da parte.
    !/[\\:"\p{Cc}]/u.test(value) &&
    value.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..')
  )
}

function isDate(value: string): boolean {
  if (!DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  // Um dia que não existe, como 30 de fevereiro, pode passar para o mês seguinte.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

export function readId(fields: Fields, name: string): string {
  const value = fields[name]
  return isId(value) ? value : invalid(name)
}

/** Texto obrigatório e não vazio. */
export function readText(fields: Fields, name: string): string {
  return readOptionalText(fields, name) ?? invalid(name)
}

export function readOptionalText(fields: Fields, name: string): string | null {
  const value = fields[name] ?? null
  if (value === null) return null
  if (typeof value !== 'string') return invalid(name)
  return value.trim() === '' ? null : value
}

/** Texto em que os espaços contam, e que pode ser vazio. */
export function readRawText(fields: Fields, name: string): string {
  const value = fields[name] ?? ''
  return typeof value === 'string' ? value : invalid(name)
}

export function readAudio(fields: Fields): string | null {
  const value = readOptionalText(fields, 'audio')
  return value === null || isAudioPath(value) ? value : invalid('audio')
}

/**
 * O trecho de um áudio, sem conferir. Um inválido não é um problema do arquivo: o card toca o áudio
 * inteiro (RN-70). O que nem é texto vira `''`, para o app saber que há algo ali.
 */
export function readClipText(fields: Fields): string | null {
  const value = fields['clip'] ?? null
  return value === null || typeof value === 'string' ? value : ''
}

export function readDateTime(fields: Fields, name: string): string {
  const value = fields[name]
  if (typeof value !== 'string') return invalid(name)
  const date = DATE_TIME.exec(value)?.[1]
  return date !== undefined && isDate(date) && !Number.isNaN(Date.parse(value)) ? value : invalid(name)
}

export function readDate(fields: Fields, name: string): string {
  const value = fields[name]
  return typeof value === 'string' && isDate(value) ? value : invalid(name)
}

export function readInteger(fields: Fields, name: string, min: number, max = Number.MAX_SAFE_INTEGER): number {
  const value = fields[name]
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return invalid(name)
  const number = Number(value)
  return number >= min && number <= max ? number : invalid(name)
}

export function readIds(fields: Fields, name: string): string[] {
  const value = fields[name] ?? []
  return Array.isArray(value) && value.every(isId) ? value : invalid(name)
}
