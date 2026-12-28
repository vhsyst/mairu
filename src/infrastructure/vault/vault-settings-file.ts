import { isDeepStrictEqual } from 'node:util'
import type { Vault } from '../../domain/vaults/vault'
import { isId } from './fields'
import { VaultFileError } from './vault-file-error'

export const VAULT_FORMAT = 1

type JsonObject = Record<string, unknown>

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function parseJson(text: string): JsonObject {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new VaultFileError('invalid-json')
  }
  if (!isObject(json)) throw new VaultFileError('invalid-json')
  return json
}

export function parseVault(text: string): Vault {
  const json = parseJson(text)
  const check = (valid: boolean, name: string) => {
    if (!valid) throw new VaultFileError('invalid-field', name)
  }

  const { format, id, name } = json
  check(Number.isInteger(format) && (format as number) >= 1, 'format')
  // RN-54: antes de conferir o resto, que pode ter mudado na versão nova.
  if ((format as number) > VAULT_FORMAT) throw new VaultFileError('newer-format', String(format))

  check(isId(id), 'id')
  check(typeof name === 'string' && name.trim() !== '', 'name')
  const review = isObject(json['review']) ? json['review'] : {}
  const { newPerDay, retention, dayStart, fsrs, weights } = review
  check(Number.isInteger(newPerDay) && (newPerDay as number) >= 0, 'review.newPerDay')
  check(typeof retention === 'number' && retention > 0 && retention < 1, 'review.retention')
  check(typeof dayStart === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(dayStart), 'review.dayStart')
  check(fsrs === 'FSRS-7', 'review.fsrs')
  check(
    weights === null || (Array.isArray(weights) && weights.every((weight) => typeof weight === 'number')),
    'review.weights',
  )
  return { id, name, review: { newPerDay, retention, dayStart, fsrs, weights } } as Vault
}

/** Texto do `mairu.json`, com os campos desconhecidos de `original` mantidos. */
export function formatVault(vault: Vault, original: string | null): string {
  if (original !== null && isDeepStrictEqual(parseVault(original), vault)) return original
  const json = original === null ? {} : parseJson(original)
  const review = isObject(json['review']) ? json['review'] : {}
  const updated = {
    ...json,
    format: VAULT_FORMAT,
    id: vault.id,
    name: vault.name,
    review: { ...review, ...vault.review },
  }
  const text = `${JSON.stringify(updated, null, 2)}\n`
  // Também recusa valores inválidos, como uma retenção de 100%.
  if (!isDeepStrictEqual(parseVault(text), vault)) throw new VaultFileError('ambiguous-text')
  return text
}
