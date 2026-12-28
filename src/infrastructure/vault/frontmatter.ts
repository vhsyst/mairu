import { type Document, isMap, parseDocument, Scalar, stringify, YAMLSeq } from 'yaml'
import { VaultFileError } from './vault-file-error'

/** Campos que o app conhece. `null` significa campo ausente. */
export type FieldValues = Record<string, string | number | string[] | null>

// O corpo começa logo depois da linha `---`.
const FRONTMATTER = /^---[ \t]*\n((?:[^\n]*\n)*?)---[ \t]*(?:\n|$)/

/** Divide o arquivo, sem interpretar o YAML. */
export function splitFrontmatter(text: string): { yaml: string; body: string } {
  const match = FRONTMATTER.exec(text)
  if (!match) throw new VaultFileError('invalid-frontmatter')
  return { yaml: match[1] ?? '', body: text.slice(match[0].length) }
}

/**
 * Todo valor simples é lido como texto. No esquema comum do YAML, o id `012345678901` viraria um
 * número e perderia o zero.
 */
function parseYaml(yaml: string): Document {
  const document = parseDocument(yaml, {
    schema: 'failsafe',
    customTags: (tags) => [...tags, 'null'],
    logLevel: 'error',
  })
  const [error] = document.errors
  if (error) throw new VaultFileError('invalid-frontmatter', error.code)
  return document
}

export function parseFields(yaml: string): Record<string, unknown> {
  const document = parseYaml(yaml)
  if (!isMap(document.contents)) throw new VaultFileError('invalid-frontmatter')
  try {
    return document.toJS() as Record<string, unknown>
  } catch {
    // Referências do YAML em excesso ou sem destino.
    throw new VaultFileError('invalid-frontmatter')
  }
}

/** Altera só os campos que mudaram. Os outros, mesmo desconhecidos, continuam no arquivo. */
export function updateFields(yaml: string, previous: FieldValues, next: FieldValues): string {
  const changed = [...new Set([...Object.keys(previous), ...Object.keys(next)])].filter(
    (key) => JSON.stringify(previous[key] ?? null) !== JSON.stringify(next[key] ?? null),
  )
  if (changed.length === 0) return yaml

  const document = parseYaml(yaml)
  for (const key of changed) {
    const value = next[key] ?? null
    if (value === null) document.delete(key)
    else document.set(key, toNode(value))
  }
  return document.toString({ lineWidth: 0, flowCollectionPadding: false })
}

function toNode(value: string | number | string[]) {
  if (!Array.isArray(value)) return toScalar(value)
  const list = new YAMLSeq<Scalar>()
  list.flow = true
  list.items = value.map(toScalar)
  return list
}

function toScalar(value: string | number): Scalar {
  const scalar = new Scalar(String(value))
  // Aspas em textos como "2024", para outros programas não os lerem como número.
  if (typeof value === 'string' && /^["']/.test(stringify(value))) scalar.type = Scalar.QUOTE_DOUBLE
  return scalar
}
