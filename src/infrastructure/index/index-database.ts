import Database from 'better-sqlite3'
import type {
  IndexedCard,
  ItemKind,
  SearchableKind,
  SearchMatches,
  StoredItem,
  VaultProblem,
} from '../../application/ports'
import { searchableTextOf } from '../../application/search/searchable-text'
import type { HistoryEvent, ReviewEvent, StoryHistoryEvent } from '../../domain/history/history-event'
import { type EffectiveEvent, mergeHistory } from '../../domain/history/merge-history'
import type { Period } from '../../domain/review/period'
import type { ReviewScheduler, Schedule } from '../../domain/review/schedule'
import { nextDay } from '../../domain/review/study-day'
import { foldText, type SearchQuery } from '../../domain/search/search-query'
import { HISTORY_FOLDER } from '../vault/vault-paths'

/**
 * Aumente ao mudar as tabelas ou o que é guardado nelas: o índice antigo é refeito. Vale também para um
 * tipo novo de evento, porque a versão anterior o ignorou e não leria de novo um arquivo que não mudou.
 */
const INDEX_VERSION = 6

/** A partir daqui, juntar todo o histórico de uma vez é mais rápido do que buscar card por card. */
const MANY_CARDS = 1000

// `items` guarda também as cópias com id repetido: se uma sair, a outra volta a valer.
// `events` guarda os eventos como estão nos arquivos, e `mergeHistory` decide quais contam.
// `texts` tem o texto de cada item, com o mesmo `rowid`, já sem acentos nem maiúsculas.
const SCHEMA = `
  CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
  CREATE TABLE files (path TEXT PRIMARY KEY, size INTEGER, mtime REAL) WITHOUT ROWID;
  CREATE TABLE problems (path TEXT NOT NULL, line INTEGER, reason TEXT NOT NULL, detail TEXT);
  CREATE TABLE items (
    path TEXT PRIMARY KEY, kind TEXT NOT NULL, id TEXT NOT NULL, revision TEXT NOT NULL, parent TEXT,
    created TEXT, value TEXT NOT NULL
  );
  CREATE TABLE events (
    id TEXT NOT NULL, path TEXT NOT NULL, card TEXT, target TEXT, story TEXT, data TEXT NOT NULL
  );
  CREATE TABLE schedules (
    card TEXT PRIMARY KEY, dueAt TEXT NOT NULL, dueDay TEXT NOT NULL, firstReviewDay TEXT NOT NULL,
    lastReviewAt TEXT NOT NULL, lastRating INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE VIRTUAL TABLE texts USING fts5(name, body, tokenize = 'unicode61 remove_diacritics 2', prefix = '2 3');
  PRAGMA user_version = ${INDEX_VERSION};
`

// Criados depois de preencher as tabelas: mantê-los a cada linha custava um terço do tempo de refazer o índice.
const INDEXES = `
  CREATE INDEX problems_by_path ON problems (path);
  CREATE INDEX items_by_id ON items (id);
  CREATE INDEX items_by_kind ON items (kind);
  CREATE INDEX items_by_parent ON items (parent) WHERE parent IS NOT NULL;
  CREATE INDEX events_by_id ON events (id);
  CREATE INDEX events_by_path ON events (path);
  CREATE INDEX events_by_card ON events (card) WHERE card IS NOT NULL;
  CREATE INDEX events_by_story ON events (story) WHERE story IS NOT NULL;
  CREATE INDEX events_by_target ON events (target) WHERE target IS NOT NULL;
`

const IS_UNIQUE = 'NOT EXISTS (SELECT 1 FROM items AS other WHERE other.id = items.id AND other.path <> items.path)'

export interface FileStamp {
  size: number
  /** `null` faz o arquivo ser relido na próxima atualização. */
  mtime: number | null
}

export type FileContent =
  | { type: 'item'; item: StoredItem }
  | { type: 'history'; events: HistoryEvent[]; problems: VaultProblem[] }
  | { type: 'problem'; problem: VaultProblem }

type ItemRow = { path: string; kind: ItemKind; revision: string; parent: string | null; value: string }

/** O arquivo do índice está danificado, e não o vault: basta apagá-lo e refazer. */
export function isDamagedIndex(error: unknown): boolean {
  return error instanceof Database.SqliteError && /^SQLITE_(CORRUPT|NOTADB)/.test(error.code)
}

/** As tabelas do índice. Não lê o vault: recebe o que já foi lido ou gravado nele. */
export class IndexDatabase {
  readonly #db: Database.Database
  readonly #statements = new Map<string, Database.Statement<unknown[]>>()

  constructor(path: string) {
    this.#db = new Database(path)
    try {
      // Com WAL, a janela consulta o índice anterior enquanto o worker grava o novo.
      this.#db.pragma('journal_mode = WAL')
      this.#db.pragma('synchronous = NORMAL')
    } catch (error) {
      this.#db.close()
      throw error
    }
  }

  close(): void {
    this.#db.close()
  }

  transaction<T>(action: () => T): T {
    return this.#db.transaction(action).immediate()
  }

  isCurrent(): boolean {
    return this.#db.pragma('user_version', { simple: true }) === INDEX_VERSION
  }

  /** Apaga tudo, de qualquer versão, e guarda `files`. */
  refill(files: Iterable<{ path: string; stamp: FileStamp; content: FileContent }>): void {
    const tables = this.#db
      .prepare<[], string>(
        // As virtuais primeiro: elas levam as suas tabelas internas, que não podem sair antes.
        `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
         ORDER BY sql LIKE 'CREATE VIRTUAL%' DESC`,
      )
      .pluck()
      .all()
    for (const table of tables) this.#db.exec(`DROP TABLE IF EXISTS "${table}"`)
    this.#db.exec(SCHEMA)
    for (const { path, stamp, content } of files) {
      this.#insertFile(path, stamp, content)
      for (const [data, event] of eventsByText(content)) this.#insertEvent(path, event, data)
    }
    this.#db.exec(INDEXES)
  }

  getMeta(key: string): string | null {
    return this.#all<{ value: string }>('SELECT value FROM meta WHERE key = ?', key)[0]?.value ?? null
  }

  setMeta(key: string, value: string): void {
    this.#run('INSERT OR REPLACE INTO meta VALUES (?, ?)', key, value)
  }

  files(): Map<string, FileStamp> {
    const rows = this.#all<FileStamp & { path: string }>('SELECT path, size, mtime FROM files')
    return new Map(rows.map(({ path, size, mtime }) => [path, { size, mtime }]))
  }

  /** Troca tudo o que veio do arquivo. Devolve os eventos que entraram ou saíram. */
  replaceFile(path: string, stamp: FileStamp, content: FileContent): HistoryEvent[] {
    this.#deleteFile(path)
    this.#insertFile(path, stamp, content)
    return this.#replaceEvents(path, eventsByText(content))
  }

  removeFile(path: string): HistoryEvent[] {
    this.#deleteFile(path)
    return this.#replaceEvents(path, new Map())
  }

  /** Um evento que acabou de ser acrescentado ao arquivo, que será relido na próxima atualização. */
  addEvent(path: string, event: HistoryEvent): void {
    this.#run('INSERT INTO files VALUES (?, 0, NULL) ON CONFLICT (path) DO UPDATE SET mtime = NULL', path)
    const data = textOf(event)
    // Uma atualização pode ter lido o arquivo entre a gravação e este aviso.
    const known = this.#all('SELECT 1 FROM events WHERE id = ? AND path = ? AND data = ?', event.id, path, data)
    if (known.length === 0) this.#insertEvent(path, event, data)
  }

  /** Problemas de pastas, que não têm arquivo no índice. */
  replaceFolderProblems(problems: readonly VaultProblem[]): void {
    this.#run('DELETE FROM problems WHERE path NOT IN (SELECT path FROM files)')
    for (const problem of problems) this.#saveProblem(problem)
  }

  /**
   * Cards cujo agendamento pode mudar com estes eventos. Um `undo` ou um id repetido pode mudar o que
   * vale em outro arquivo e até em outro card.
   */
  cardsAffectedBy(events: readonly HistoryEvent[]): Set<string> {
    const cards = new Set<string>()
    const targets = new Set<string>()
    const collect = (event: HistoryEvent) => {
      if (event.type === 'review') cards.add(event.card)
      if (event.type === 'undo') targets.add(event.target)
    }
    for (const event of events) collect(event)
    for (const id of new Set(events.map((event) => event.id))) for (const copy of this.#eventsWithId(id)) collect(copy)
    for (const id of targets)
      for (const event of this.#eventsWithId(id)) if (event.type === 'review') cards.add(event.card)
    return cards
  }

  /** Recalcula os agendamentos de `cards`, ou de todos se for `null`. Devolve quantos cards calculou. */
  updateSchedules(
    cards: ReadonlySet<string> | null,
    scheduler: ReviewScheduler,
    onProgress: (done: number, total: number) => void = () => {},
  ): number {
    if (cards === null) this.#run('DELETE FROM schedules')
    const all = cards === null || cards.size > MANY_CARDS ? this.#allReviews() : null
    const ids = cards ?? new Set(all?.keys())
    let done = 0
    for (const card of ids) {
      const schedule = scheduler.scheduleOf(all ? (all.get(card) ?? []) : this.#reviewsOf(card))
      if (schedule) {
        const { dueAt, dueDay, firstReviewDay, lastReviewAt, lastRating } = schedule
        const values = [card, dueAt, dueDay, firstReviewDay, lastReviewAt, lastRating]
        this.#run('INSERT OR REPLACE INTO schedules VALUES (?, ?, ?, ?, ?, ?)', ...values)
      } else this.#run('DELETE FROM schedules WHERE card = ?', card)
      onProgress(++done, ids.size)
    }
    return ids.size
  }

  items(kind: ItemKind): StoredItem[] {
    return this.#all<ItemRow>(`SELECT * FROM items WHERE kind = ? AND ${IS_UNIQUE} ORDER BY path`, kind).map(toItem)
  }

  item(id: string): StoredItem | null {
    const rows = this.#all<ItemRow>('SELECT * FROM items WHERE id = ?', id)
    return rows.length === 1 ? toItem(rows[0]!) : null
  }

  cardsOf(deckPath: string): StoredItem[] {
    return this.#childrenOf(deckPath, 'card')
  }

  notesOf(storyPath: string): StoredItem[] {
    return this.#childrenOf(storyPath, 'note')
  }

  translationOf(storyPath: string): StoredItem | null {
    return this.#childrenOf(storyPath, 'translation')[0] ?? null
  }

  cardCounts(): Map<string, number> {
    const rows = this.#all<{ parent: string; count: number }>(
      `SELECT parent, COUNT(*) AS count FROM items WHERE kind = 'card' AND ${IS_UNIQUE} GROUP BY parent`,
    )
    return new Map(rows.map(({ parent, count }) => [parent, count]))
  }

  /**
   * Procura o caminho entre aspas no JSON do item, o que serve também às partes de uma história. Ignora
   * maiúsculas, porque no Windows os dois nomes são o mesmo arquivo. Inclui os itens com id repetido.
   */
  usesAudio(path: string): boolean {
    const sql = `SELECT 1 FROM items WHERE kind IN ('card', 'story') AND instr(lower(value), lower(?)) > 0 LIMIT 1`
    return this.#all(sql, JSON.stringify(path)).length > 0
  }

  /** Só cards que existem: o histórico de um card excluído é ignorado. */
  cards(): IndexedCard[] {
    const rows = this.#all<{ id: string; created: string; deckPath: string } & (Schedule | { dueAt: null })>(
      `SELECT items.id, items.created, items.parent AS deckPath,
         dueAt, dueDay, firstReviewDay, lastReviewAt, lastRating
       FROM items LEFT JOIN schedules ON schedules.card = items.id
       WHERE kind = 'card' AND ${IS_UNIQUE} ORDER BY items.path`,
    )
    return rows.map((row) => {
      const { id, created, deckPath } = row
      if (row.dueAt === null) return { id, created, deckPath, schedule: null }
      const { dueAt, dueDay, firstReviewDay, lastReviewAt, lastRating } = row
      return { id, created, deckPath, schedule: { dueAt, dueDay, firstReviewDay, lastReviewAt, lastRating } }
    })
  }

  scheduleOf(card: string): Schedule | null {
    const sql = 'SELECT dueAt, dueDay, firstReviewDay, lastReviewAt, lastRating FROM schedules WHERE card = ?'
    return this.#all<Schedule>(sql, card)[0] ?? null
  }

  /** Lê só as pastas dos meses do período. O último dia de estudo termina na madrugada do dia seguinte. */
  reviewsWithin({ start, end }: Period): ReviewEvent[] {
    const from = `${HISTORY_FOLDER}/${start.slice(0, 7)}/`
    // `0` vem logo depois de `/`: entram todos os arquivos do último mês.
    const until = `${HISTORY_FOLDER}/${nextDay(end).slice(0, 7)}0`
    return this.#mergeReviews('path >= ? AND path < ? AND +card IS NOT NULL', from, until)
  }

  storyEvents(story: string): StoryHistoryEvent[] {
    return this.#mergeStoryEvents('story = ?', story).filter((event) => event.story === story)
  }

  allStoryEvents(): Map<string, StoryHistoryEvent[]> {
    return Map.groupBy(this.#mergeStoryEvents('story IS NOT NULL'), ({ story }) => story)
  }

  search(query: SearchQuery, { limit, except }: { limit: number; except: string | null }): SearchMatches {
    const found: SearchMatches = {
      story: { total: 0, matches: [] },
      translation: { total: 0, matches: [] },
      card: { total: 0, matches: [] },
      deck: { total: 0, matches: [] },
      note: { total: 0, matches: [] },
    }
    if (query.length === 0) return found
    const prefixes = query.filter(({ match }) => match === 'prefix').map(({ text }) => `"${text.replaceAll('"', '')}"*`)
    const inside = query.filter(({ match }) => match === 'inside').map(({ text }) => text)
    const conditions = [
      ...(prefixes.length > 0 ? ['texts MATCH ?'] : []),
      // O FTS5 não separa as palavras do japonês e do chinês.
      ...inside.map(() => 'instr(name || char(10) || body, ?) > 0'),
    ]
    // A ordem por relevância só existe com MATCH. O que está em `name` pesa mais.
    const score = prefixes.length > 0 ? 'bm25(texts, 5.0, 1.0)' : 'instr(name, ?) = 0'
    const rows = this.#all<ItemRow & { kind: SearchableKind; total: number; parentId: string | null }>(
      `WITH found AS MATERIALIZED (SELECT rowid AS row, ${score} AS score FROM texts WHERE ${conditions.join(' AND ')}),
         ranked AS (
           SELECT row, COUNT(*) OVER (PARTITION BY kind) AS total,
             ROW_NUMBER() OVER (PARTITION BY kind ORDER BY score, path) AS place
           FROM found JOIN items ON items.rowid = row
           WHERE path IS NOT ? AND parent IS NOT ? AND ${IS_UNIQUE}
         )
       SELECT items.*, total, (SELECT id FROM items AS owner WHERE owner.path = items.parent) AS parentId
       FROM ranked JOIN items ON items.rowid = row WHERE place <= ? ORDER BY place`,
      ...(prefixes.length > 0 ? [prefixes.join(' ')] : [inside[0]]),
      ...inside,
      except,
      // Sem isto, `parent IS NOT NULL` tiraria os itens que não estão dentro de outro.
      except ?? '',
      limit,
    )
    for (const row of rows) {
      const group = found[row.kind]
      group.total = row.total
      group.matches.push({ item: toItem(row), parentId: row.parentId })
    }
    return found
  }

  problems(): VaultProblem[] {
    const rows = this.#all<Omit<VaultProblem, 'line'> & { line: number | null }>(
      `SELECT path, line, reason, detail FROM problems
       UNION ALL SELECT path, NULL, 'duplicate-id', id FROM items WHERE NOT ${IS_UNIQUE}
       ORDER BY path, line`,
    )
    return rows.map(({ line, ...problem }) => (line === null ? problem : { ...problem, line }))
  }

  #childrenOf(parent: string, kind: ItemKind): StoredItem[] {
    const sql = `SELECT * FROM items WHERE parent = ? AND kind = ? AND ${IS_UNIQUE} ORDER BY path`
    return this.#all<ItemRow>(sql, parent, kind).map(toItem)
  }

  #deleteFile(path: string): void {
    this.#run('DELETE FROM texts WHERE rowid = (SELECT rowid FROM items WHERE path = ?)', path)
    for (const table of ['files', 'items', 'problems']) this.#run(`DELETE FROM ${table} WHERE path = ?`, path)
  }

  /** Tudo, menos os eventos. */
  #insertFile(path: string, stamp: FileStamp, content: FileContent): void {
    this.#run('INSERT INTO files VALUES (?, ?, ?)', path, stamp.size, stamp.mtime)
    if (content.type === 'item') this.#saveItem(content.item)
    if (content.type === 'problem') this.#saveProblem(content.problem)
    if (content.type === 'history') for (const problem of content.problems) this.#saveProblem(problem)
  }

  #saveItem(item: StoredItem): void {
    const { kind, value, path, revision, parentPath } = item
    const created = 'created' in value ? value.created : null
    const values = [path, kind, value.id, revision, parentPath, created, JSON.stringify(value)]
    this.#run('INSERT INTO items VALUES (?, ?, ?, ?, ?, ?, ?)', ...values)
    const text = searchableTextOf(item)
    if (text)
      this.#run(
        'INSERT INTO texts (rowid, name, body) VALUES (last_insert_rowid(), ?, ?)',
        foldText(text.name),
        foldText(text.body),
      )
  }

  #saveProblem({ path, line, reason, detail }: VaultProblem): void {
    this.#run('INSERT INTO problems VALUES (?, ?, ?, ?)', path, line ?? null, reason, detail)
  }

  #replaceEvents(path: string, current: ReadonlyMap<string, HistoryEvent>): HistoryEvent[] {
    const rows = this.#all<{ id: string; data: string }>('SELECT id, data FROM events WHERE path = ?', path)
    const previous = new Map(rows.map(({ id, data }) => [data, id]))
    const changed: HistoryEvent[] = []
    for (const [data, id] of previous) {
      if (current.has(data)) continue
      this.#run('DELETE FROM events WHERE id = ? AND path = ? AND data = ?', id, path, data)
      changed.push(JSON.parse(data) as HistoryEvent)
    }
    for (const [data, event] of current) {
      if (previous.has(data)) continue
      this.#insertEvent(path, event, data)
      changed.push(event)
    }
    return changed
  }

  #insertEvent(path: string, event: HistoryEvent, data: string): void {
    const card = event.type === 'review' ? event.card : null
    const target = event.type === 'undo' ? event.target : null
    const story = 'story' in event ? event.story : null
    this.#run('INSERT INTO events VALUES (?, ?, ?, ?, ?, ?)', event.id, path, card, target, story, data)
  }

  #eventsWithId(id: string): HistoryEvent[] {
    return this.#all<{ data: string }>('SELECT data FROM events WHERE id = ?', id).map(toEvent)
  }

  #allReviews(): Map<string, ReviewEvent[]> {
    const byCard = new Map<string, ReviewEvent[]>()
    const events = this.#all<{ data: string }>('SELECT data FROM events').map(toEvent)
    for (const review of mergeHistory([events]).filter(isReview)) {
      const reviews = byCard.get(review.card)
      if (reviews) reviews.push(review)
      else byCard.set(review.card, [review])
    }
    return byCard
  }

  #reviewsOf(card: string): ReviewEvent[] {
    return this.#mergeReviews('card = ?', card).filter((review) => review.card === card)
  }

  /** Busca também as cópias e os `undo` de cada revisão, para `mergeHistory` decidir como se visse tudo. */
  #mergeReviews(condition: string, ...values: string[]): ReviewEvent[] {
    const events = this.#all<{ data: string }>(
      `WITH reviews AS (SELECT id FROM events WHERE ${condition}),
         related AS (SELECT id FROM reviews UNION SELECT id FROM events WHERE target IN (SELECT id FROM reviews))
       SELECT data FROM events WHERE id IN (SELECT id FROM related)`,
      ...values,
    ).map(toEvent)
    return mergeHistory([events]).filter(isReview)
  }

  /** Busca também as cópias de cada evento, para `mergeHistory` escolher a que vale. */
  #mergeStoryEvents(condition: string, ...values: string[]): StoryHistoryEvent[] {
    const sql = `SELECT data FROM events WHERE id IN (SELECT id FROM events WHERE ${condition})`
    const events = this.#all<{ data: string }>(sql, ...values).map(toEvent)
    return mergeHistory([events]).filter((event) => event.type !== 'review')
  }

  #all<Row>(sql: string, ...values: unknown[]): Row[] {
    return this.#prepare(sql).all(...values) as Row[]
  }

  #run(sql: string, ...values: unknown[]): void {
    this.#prepare(sql).run(...values)
  }

  #prepare(sql: string): Database.Statement<unknown[]> {
    let statement = this.#statements.get(sql)
    if (!statement) this.#statements.set(sql, (statement = this.#db.prepare<unknown[]>(sql)))
    return statement
  }
}

const isReview = (event: EffectiveEvent) => event.type === 'review'

const toEvent = ({ data }: { data: string }) => JSON.parse(data) as HistoryEvent

/** O mesmo texto para o mesmo evento, seja qual for a ordem dos campos. */
const textOf = (event: HistoryEvent) => JSON.stringify(event, Object.keys(event).sort())

/** Sem as linhas repetidas dentro do mesmo arquivo. */
function eventsByText(content: FileContent): Map<string, HistoryEvent> {
  return new Map(content.type === 'history' ? content.events.map((event) => [textOf(event), event]) : [])
}

function toItem({ path, kind, revision, parent, value }: ItemRow): StoredItem {
  return { kind, value: JSON.parse(value), path, revision, parentPath: parent } as StoredItem
}
