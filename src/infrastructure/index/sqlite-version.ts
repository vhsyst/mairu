import Database from 'better-sqlite3'

/** Consulta um banco em memória, para provar que o módulo nativo carrega. */
export function readSqliteVersion(): string {
  const database = new Database(':memory:')
  try {
    return database.prepare<[], string>('SELECT sqlite_version()').pluck().get() ?? ''
  } finally {
    database.close()
  }
}
