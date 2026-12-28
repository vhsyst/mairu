import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import Database from 'better-sqlite3'
import { DefaultScheduler, type Grade } from 'ts-fsrs'
import { parse } from 'yaml'

// Protótipo da T-04, só para medir. A leitura e o índice definitivos vêm nas T-06 a T-09.

export interface OpenResult {
  files: number
  changedFiles: number
  scheduledCards: number
  problems: number
  dueToday: number
  reviewAgain: number
  newCards: number
  ms: { scan: number; read: number; index: number; schedule: number; queue: number; total: number }
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS files (path TEXT PRIMARY KEY, size INTEGER, mtime REAL) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS problems (path TEXT PRIMARY KEY, message TEXT) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS items (path TEXT PRIMARY KEY, kind TEXT, id TEXT, fields TEXT, body TEXT) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS items_by_kind ON items (kind, id);
  CREATE TABLE IF NOT EXISTS events (
    id TEXT, path TEXT, type TEXT, card TEXT, target TEXT, rating INTEGER, story TEXT, part TEXT, at INTEGER,
    PRIMARY KEY (id, path)
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS events_by_path ON events (path);
  CREATE INDEX IF NOT EXISTS events_by_card ON events (card) WHERE card IS NOT NULL;
  CREATE INDEX IF NOT EXISTS events_by_target ON events (target) WHERE target IS NOT NULL;
  CREATE TABLE IF NOT EXISTS schedules (card TEXT PRIMARY KEY, due INTEGER, last_rating INTEGER, reviews INTEGER) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS schedules_by_due ON schedules (due);
`

interface FileInfo {
  path: string
  size: number
  mtime: number
}

interface EventRow {
  id: string
  type: string
  card: string | null
  target: string | null
  rating: number | null
  story: string | null
  part: string | null
  at: number
}

function scan(root: string): FileInfo[] {
  const files: FileInfo[] = []
  const visit = (folder: string) => {
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue
      const path = folder ? `${folder}/${entry.name}` : entry.name
      if (entry.isDirectory()) visit(path)
      else if (path.endsWith('.md') || path.endsWith('.jsonl')) {
        const stats = statSync(join(root, path))
        files.push({ path, size: stats.size, mtime: stats.mtimeMs })
      }
    }
  }
  visit('')
  return files
}

function kindOf(path: string): string {
  if (path.startsWith('listening/')) return 'listening'
  if (path.endsWith('/story.md')) return 'story'
  if (path.endsWith('/deck.md')) return 'deck'
  return path.includes('/cards/') ? 'card' : 'note'
}

function parseItem(content: string): { id: string; fields: string; body: string } {
  if (/^(<{7}|>{7}) /m.test(content)) throw new Error('conflito do git')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(content)
  if (!match) throw new Error('sem frontmatter')
  const fields = parse(match[1] ?? '') as { id?: unknown } | null
  if (typeof fields?.id !== 'string') throw new Error('sem id')
  return { id: fields.id, fields: JSON.stringify(fields), body: content.slice(match[0].length).trim() }
}

function parseHistory(content: string): EventRow[] {
  const lines = content.split('\n')
  // Sem quebra no fim, a última linha está incompleta e é ignorada.
  lines.pop()
  return lines
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const event = JSON.parse(line) as Partial<Omit<EventRow, 'at'>> & { id: string; type: string; at: string }
      return {
        id: event.id,
        type: event.type,
        card: event.card ?? null,
        target: event.target ?? null,
        rating: event.rating ?? null,
        story: event.story ?? null,
        part: event.part ?? null,
        at: Date.parse(event.at),
      }
    })
}

const eventKey = (event: EventRow) =>
  [event.id, event.type, event.card, event.target, event.rating, event.at].join('|')

/** Abre o vault e devolve o que a tela inicial precisa. Só relê o que mudou desde o último índice. */
export async function openVault(root: string, indexPath: string, now: Date): Promise<OpenResult> {
  const start = performance.now()
  const files = scan(root)
  const scanned = performance.now()

  mkdirSync(dirname(indexPath), { recursive: true })
  const db = new Database(indexPath)
  try {
    db.pragma('journal_mode = WAL')
    db.pragma('synchronous = NORMAL')
    db.exec(SCHEMA)

    const known = new Map(
      db
        .prepare<[], FileInfo>('SELECT path, size, mtime FROM files')
        .all()
        .map((file) => [file.path, file]),
    )
    const changed = files.filter((file) => {
      const previous = known.get(file.path)
      known.delete(file.path)
      return previous?.size !== file.size || previous.mtime !== file.mtime
    })
    const removed = [...known.keys()]
    const contents = changed.map((file) => readFileSync(join(root, file.path), 'utf8'))
    const read = performance.now()

    let indexed = read
    let scheduledCards = 0
    db.exec('BEGIN')
    try {
      const affected = updateFiles(db, changed, contents, removed)
      indexed = performance.now()
      scheduledCards = await updateSchedules(db, affected)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    const scheduled = performance.now()

    const queue = readQueue(db, now)
    const end = performance.now()
    return {
      files: files.length,
      changedFiles: changed.length + removed.length,
      scheduledCards,
      ...queue,
      ms: {
        scan: scanned - start,
        read: read - scanned,
        index: indexed - read,
        schedule: scheduled - indexed,
        queue: end - scheduled,
        total: end - start,
      },
    }
  } finally {
    db.close()
  }
}

/** Atualiza os itens e os eventos, e devolve os cards cujo agendamento pode ter mudado. */
function updateFiles(db: Database.Database, changed: FileInfo[], contents: string[], removed: string[]): Set<string> {
  const saveFile = db.prepare('INSERT OR REPLACE INTO files VALUES (?, ?, ?)')
  const saveItem = db.prepare('INSERT OR REPLACE INTO items VALUES (?, ?, ?, ?, ?)')
  const saveProblem = db.prepare('INSERT OR REPLACE INTO problems VALUES (?, ?)')
  const saveEvent = db.prepare(
    'INSERT OR IGNORE INTO events VALUES (@id, @path, @type, @card, @target, @rating, @story, @part, @at)',
  )
  const eventsOf = db.prepare<[string], EventRow>('SELECT * FROM events WHERE path = ?')
  const deleteEvent = db.prepare('DELETE FROM events WHERE id = ? AND path = ?')
  const forget = ['files', 'items', 'problems'].map((table) => db.prepare(`DELETE FROM ${table} WHERE path = ?`))
  const cardOf = db.prepare<[string], string | null>('SELECT card FROM events WHERE id = ?').pluck()

  const affected = new Set<string>()
  const undone: string[] = []
  const track = (event: EventRow) => {
    if (event.type === 'review' && event.card) affected.add(event.card)
    if (event.type === 'undo' && event.target) undone.push(event.target)
  }
  const replaceEvents = (path: string, events: EventRow[]) => {
    const previous = new Map(eventsOf.all(path).map((event) => [eventKey(event), event]))
    const added = events.filter((event) => !previous.delete(eventKey(event)))
    for (const event of previous.values()) {
      track(event)
      deleteEvent.run(event.id, path)
    }
    for (const event of added) {
      track(event)
      saveEvent.run({ ...event, path })
    }
  }

  for (const path of removed) {
    replaceEvents(path, [])
    for (const statement of forget) statement.run(path)
  }
  changed.forEach((file, index) => {
    const content = contents[index] ?? ''
    for (const statement of forget) statement.run(file.path)
    saveFile.run(file.path, file.size, file.mtime)
    try {
      if (file.path.endsWith('.jsonl')) replaceEvents(file.path, parseHistory(content))
      else {
        const item = parseItem(content)
        saveItem.run(file.path, kindOf(file.path), item.id, item.fields, item.body)
      }
    } catch (error) {
      saveProblem.run(file.path, String(error))
    }
  })

  // Só no fim: a revisão desfeita pode estar no arquivo de outra instalação.
  for (const target of undone) {
    const card = cardOf.get(target)
    if (card) affected.add(card)
  }
  return affected
}

async function updateSchedules(db: Database.Database, cards: Set<string>): Promise<number> {
  const scheduler = await DefaultScheduler({
    version: 'FSRS-7',
    desiredRetention: 0.9,
    learningSteps: ['10m'],
    relearningSteps: ['10m'],
    enableFuzz: false,
  })
  // GROUP BY descarta o mesmo evento repetido em dois arquivos.
  const reviewsOf = db.prepare<[string], { rating: number; at: number }>(`
    SELECT rating, at FROM events AS review
    WHERE card = ? AND type = 'review'
      AND NOT EXISTS (SELECT 1 FROM events WHERE target = review.id AND type = 'undo')
    GROUP BY id ORDER BY at, id
  `)
  const save = db.prepare('INSERT OR REPLACE INTO schedules VALUES (?, ?, ?, ?)')
  const remove = db.prepare('DELETE FROM schedules WHERE card = ?')

  for (const cardId of cards) {
    const reviews = reviewsOf.all(cardId)
    const first = reviews[0]
    const last = reviews.at(-1)
    if (!first || !last) {
      remove.run(cardId)
      continue
    }
    let card = scheduler.newCard({ now: new Date(first.at) })
    for (const review of reviews)
      card = scheduler.review({ card, grade: review.rating as Grade, now: new Date(review.at) }).card
    save.run(cardId, card.dueAt.getTime(), last.rating, reviews.length)
  }
  return cards.size
}

function readQueue(db: Database.Database, now: Date) {
  const count = (sql: string, ...values: number[]) => db.prepare<number[], number>(sql).pluck().get(...values) ?? 0
  const dueCards = db
    .prepare<[number], { id: string; body: string }>(
      `SELECT items.id, items.body FROM schedules JOIN items ON items.kind = 'card' AND items.id = schedules.card
       WHERE due <= ? AND last_rating > 1 ORDER BY due`,
    )
    .all(now.getTime())
  return {
    dueToday: dueCards.length,
    reviewAgain: count(
      `SELECT count(*) FROM schedules JOIN items ON items.kind = 'card' AND items.id = schedules.card WHERE last_rating = 1`,
    ),
    newCards: count(
      `SELECT count(*) FROM items WHERE kind = 'card' AND NOT EXISTS (SELECT 1 FROM schedules WHERE card = items.id)`,
    ),
    problems: count('SELECT count(*) FROM problems'),
  }
}
