import { VaultFileError } from './vault-file-error'

export type JsonObject = Record<string, unknown>

export const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function parseJson(text: string): JsonObject {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new VaultFileError('invalid-json')
  }
  if (!isObject(json)) throw new VaultFileError('invalid-json')
  return json
}
