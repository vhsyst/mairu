import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { cpus, release, tmpdir, type } from 'node:os'
import { dirname, join } from 'node:path'
import {
  createRandom,
  FULL_SIZE,
  generateVault,
  GENERATOR_VERSION,
  PULLED_HISTORY,
  type PulledCard,
  simulatePull,
  VAULT_END,
} from './generate-vault.ts'
import { indexPathOf } from '../../src/infrastructure/index/index-path.ts'
import type { AnswerResult, CreateResult, LaunchRequest, LaunchResult, StoriesResult } from './launch-app.ts'
import { median, percentile } from './stats.ts'

// Uso: npm run perf                      todas as operações, em cerca de um minuto e meio
//      npm run perf -- open              só uma: rebuild, open, pull, create, answer, listening, stories, search ou backup
//      npm run perf -- rebuild --full    refaz o índice 10 vezes em vez de 3 (cerca de 2,5 min)

const OPERATIONS = ['rebuild', 'open', 'pull', 'create', 'answer', 'listening', 'stories', 'search', 'backup']
const RUNS = 10
const QUICK_REBUILD_RUNS = 3
const CHANGED_CARDS = 200
const CREATED_CARDS = 50
const ANSWERED_CARDS = 50
const LISTENING_RUNS = 50
const STORY_RUNS = 50
const SEARCH_RUNS = 60
const BACKUP_RUNS = 3

const args = process.argv.slice(2)
const full = args.includes('--full')
const requested = args.filter((arg) => arg !== '--full')
const unknown = requested.find((arg) => !OPERATIONS.includes(arg))
if (unknown) throw new Error(`Operação desconhecida: ${unknown}. Use ${OPERATIONS.join(', ')}.`)
const shouldRun = (operation: string) => requested.length === 0 || requested.includes(operation)

const folder = join(tmpdir(), 'mairu-perf')
const vault = join(folder, 'vault')
const index = indexPathOf(folder, vault)
const output = join(folder, 'result.json')
// Só existe enquanto o vault está íntegro. Uma medição interrompida faz o vault ser gerado de novo.
const marker = join(folder, 'vault-ready.json')
const signature = JSON.stringify({ version: GENERATOR_VERSION, ...FULL_SIZE })
const electron = createRequire(import.meta.url)('electron') as unknown as string

/** Se a pasta de dados das telas já tem a cópia de segurança de hoje. */
let backedUp = false

type Launch = LaunchResult & { startedAt: number }

function launch(): Launch {
  const startedAt = Date.now()
  const result = { startedAt, ...runApp<LaunchResult>() }
  if (result.vault.problems > 0) throw new Error(`O índice tem ${result.vault.problems} arquivos com problema.`)
  return result
}

function runApp<T>(options: Partial<LaunchRequest> = {}): T {
  rmSync(output, { force: true })
  const userData = join(folder, 'user-data')
  const request: LaunchRequest = { vault, dataFolder: folder, output, userData, now: VAULT_END, ...options }
  const env: Record<string, string | undefined> = { ...process.env, MAIRU_PERF_REQUEST: JSON.stringify(request) }
  delete env['ELECTRON_RENDERER_URL']
  delete env['ELECTRON_RUN_AS_NODE']
  const child = spawnSync(electron, [join(import.meta.dirname, 'launch-app.ts')], {
    env,
    encoding: 'utf8',
    timeout: 300_000,
  })
  if (child.status !== 0 || !existsSync(output))
    throw new Error(`O app não concluiu a medição (código ${child.status}).\n${child.stderr}`)
  return JSON.parse(readFileSync(output, 'utf8')) as T
}

/** Mede `runs` vezes, depois de uma execução descartada. Uma por vez: em paralelo, uma atrasaria a outra. */
function measure(runs: number, before?: (run: number) => void): Launch[] {
  return Array.from({ length: runs + 1 }, (_, run) => {
    before?.(run)
    const result = launch()
    process.stdout.write('.')
    return result
  }).slice(1)
}

function removeIndex(): void {
  for (const suffix of ['', '-wal', '-shm']) rmSync(index + suffix, { force: true })
}

function report(name: string, target: number | null, values: number[]): void {
  const p95 = percentile(values, 95)
  const verdict = target === null ? 'sem meta' : p95 <= target ? `na meta de ${target}` : `FORA da meta de ${target}`
  console.log(`\n${name}: ${values.length} execuções, mediana ${Math.round(median(values))} ms, p95 ${Math.round(p95)} ms (${verdict})`)
}

function reportPhases(launches: Launch[]): void {
  const phases = ['sync', 'queue', 'blocked'] as const
  const text = phases.map((phase) => `${phase} ${Math.round(median(launches.map((l) => l.vault.ms[phase])))}`)
  console.log(`  etapas, em mediana (ms): ${text.join(', ')}`)
}

const vaultTime = (launches: Launch[]) => launches.map((l) => l.vault.ms.total)

function listCards(): PulledCard[] {
  return readdirSync(join(vault, 'decks')).flatMap((deck) =>
    readdirSync(join(vault, 'decks', deck, 'cards')).map((file) => ({
      path: `decks/${deck}/cards/${file}`,
      id: file.replace(/\.md$/, ''),
    })),
  )
}

mkdirSync(folder, { recursive: true })
if (!existsSync(marker) || readFileSync(marker, 'utf8') !== signature) {
  console.log(`Gerando o vault de teste em ${vault}`)
  rmSync(marker, { force: true })
  rmSync(vault, { recursive: true, force: true })
  generateVault(vault, FULL_SIZE)
  writeFileSync(marker, signature)
}

console.log(`Máquina: ${cpus()[0]?.model.trim()}, ${type()} ${release()}`)
console.log('A primeira execução de cada operação é descartada')

if (shouldRun('rebuild')) measureRebuild()
if (shouldRun('open')) measureOpen()
if (shouldRun('pull')) measurePull()
if (shouldRun('create')) measureCreate()
if (shouldRun('answer')) measureAnswer()
if (shouldRun('listening')) measureListening()
if (shouldRun('stories')) measureStories()
if (shouldRun('search')) measureSearch()
if (shouldRun('backup')) measureBackup()

function measureRebuild(): void {
  const rebuilds = measure(full ? RUNS : QUICK_REBUILD_RUNS, removeIndex)
  report('Refazer o índice do zero', 15_000, vaultTime(rebuilds))
  reportPhases(rebuilds)
}

function measureOpen(): void {
  // Nas duas medições, a execução descartada também cria ou atualiza o índice.
  const userData = prepareUserData()
  const dashboards = Array.from({ length: RUNS + 1 }, () => {
    const startedAt = Date.now()
    const shownAt = runApp<number>({ userData, showDashboard: true })
    process.stdout.write('.')
    return shownAt - startedAt
  }).slice(1)
  report('Abrir o app até o painel, com índice pronto', 3_000, dashboards)

  const opens = measure(RUNS)
  report('Só o vault, com índice pronto', 2_000, vaultTime(opens))
  console.log(`  até a janela carregar, em mediana: ${Math.round(median(opens.map((l) => l.windowLoadedAt - l.startedAt)))} ms`)
  reportPhases(opens)
  const { dueToday, reviewAgain, newCards } = opens[0]!.vault
  console.log(`  vault: ${dueToday} cards vencidos, ${reviewAgain} em "Rever hoje", ${newCards} novos`)
}

function measurePull(): void {
  const cards = listCards()
  const random = createRandom(2)
  const pulls: PulledCard[][] = Array.from({ length: RUNS + 1 }, () => {
    const picked = new Set<PulledCard>()
    while (picked.size < CHANGED_CARDS) picked.add(cards[Math.floor(random() * cards.length)] as PulledCard)
    return [...picked]
  })
  const originals = new Map(
    [PULLED_HISTORY, ...pulls.flat().map((card) => card.path)].map((path) => [path, readFileSync(join(vault, path))]),
  )
  rmSync(marker)
  try {
    const updates = measure(RUNS, (run) => {
      const cards = pulls[run] ?? []
      simulatePull(vault, cards, random)
      // Um arquivo recém-alterado seria relido também na execução seguinte.
      const past = new Date(Date.now() - 10_000)
      for (const path of [PULLED_HISTORY, ...cards.map((card) => card.path)]) utimesSync(join(vault, path), past, past)
    })
    const wrong = updates.find(
      (l) => l.vault.changedFiles !== CHANGED_CARDS + 1 || l.vault.scheduledCards !== CHANGED_CARDS,
    )
    if (wrong)
      throw new Error(`O índice releu ${wrong.vault.changedFiles} arquivos e ${wrong.vault.scheduledCards} cards.`)
    report(`Abrir o vault com ${CHANGED_CARDS} cards alterados e revisados`, null, vaultTime(updates))
    reportPhases(updates)
  } finally {
    for (const [path, content] of originals) writeFileSync(join(vault, path), content)
  }
  writeFileSync(marker, signature)
}

/** Aqui o app abre o vault sozinho, em outra pasta de dados, para não mudar as outras medições. */
function prepareUserData(): string {
  const userData = join(folder, 'user-data-create')
  mkdirSync(userData, { recursive: true })
  writeFileSync(join(userData, 'recent-vaults.json'), JSON.stringify([{ path: vault, name: 'Vault de teste' }]))
  if (!backedUp) {
    // Com a cópia de hoje já feita, ela não roda junto com as outras medições.
    runApp<number>({ userData, showDashboard: true, waitForBackup: true })
    backedUp = true
  }
  return userData
}

function measureBackup(): void {
  const userData = prepareUserData()
  const backups = join(userData, 'backups')
  const open = (waitForBackup: boolean) => {
    const startedAt = Date.now()
    const shownAt = runApp<number>({ userData, showDashboard: true, waitForBackup })
    process.stdout.write('.')
    return shownAt - startedAt
  }

  const first = Array.from({ length: BACKUP_RUNS }, () => {
    rmSync(backups, { recursive: true, force: true })
    return open(false)
  })
  report('Abrir o app copiando o vault antes, como em uma versão nova', null, first)

  // A abertura diária precisa de uma cópia completa, de outro dia.
  open(true)
  const daily = Array.from({ length: RUNS }, () => {
    // A cópia de hoje vira a de um dia antigo, e a abertura faz outra.
    const [name = ''] = readdirSync(backups)
    for (const [index, copy] of readdirSync(join(backups, name)).entries()) {
      const path = join(backups, name, copy)
      if (index > 0 || copy.startsWith('tmp-')) rmSync(path, { recursive: true, force: true })
      else renameSync(path, join(backups, name, copy.replace(/^\S+/, '2020-01-01')))
    }
    return open(false)
  })
  report('Abrir o app até o painel, com a cópia do dia em segundo plano', 3_000, daily)
}

function measureAnswer(): void {
  const userData = prepareUserData()
  const history = join(vault, 'history')
  const listHistory = () =>
    readdirSync(history, { recursive: true, encoding: 'utf8' }).filter((path) => path.endsWith('.jsonl'))
  const before = new Set(listHistory())
  rmSync(marker)
  try {
    const { flip, answer } = runApp<AnswerResult>({ userData, answerCards: ANSWERED_CARDS })
    report('Virar um card', 100, flip)
    report('Responder um card e ver o próximo', 150, answer)
  } finally {
    // As respostas vão para o arquivo de uma instalação nova, que não faz parte do vault gerado.
    for (const path of listHistory()) if (!before.has(path)) rmSync(join(history, path))
  }
  writeFileSync(marker, signature)
}

function measureListening(): void {
  // O vault gerado termina antes de hoje: sem isto, o resumo leria um mês vazio.
  const path = join(vault, 'history', new Date().toISOString().slice(0, 7), 'perflistenin.jsonl')
  rmSync(marker)
  try {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, copyLastMonth())
    const ms = runApp<number[]>({ userData: prepareUserData(), openListening: LISTENING_RUNS })
    report('Abrir o resumo de MAR', 200, ms)
  } finally {
    rmSync(path, { force: true })
  }
  writeFileSync(marker, signature)
}

function measureStories(): void {
  const { list, story } = runApp<StoriesResult>({ userData: prepareUserData(), openStories: STORY_RUNS })
  report('Abrir a lista de histórias', 300, list)
  report('Abrir uma história', 300, story)
}

function measureSearch(): void {
  report('Buscar no vault', 150, runApp<number[]>({ userData: prepareUserData(), search: SEARCH_RUNS }))
}

/** As revisões do último mês gerado, como se fossem do mês atual. */
function copyLastMonth(): string {
  const month = new Date().toISOString().slice(0, 7)
  const source = join(vault, dirname(PULLED_HISTORY))
  const lines = readdirSync(source).flatMap((file) => readFileSync(join(source, file), 'utf8').trimEnd().split('\n'))
  const copies = lines.map((line, index) => {
    const event = JSON.parse(line) as { at: string }
    // Todo mês tem pelo menos 28 dias.
    const day = String(Math.min(Number(event.at.slice(8, 10)), 28)).padStart(2, '0')
    const id = `perf${String(index).padStart(8, '0')}`
    return JSON.stringify({ ...event, id, at: `${month}-${day}${event.at.slice(10)}` })
  })
  return `${copies.join('\n')}\n`
}

function measureCreate(): void {
  const userData = prepareUserData()
  const before = new Set(listCards().map(({ path }) => path))
  rmSync(marker)
  try {
    const { ms } = runApp<CreateResult>({ userData, createCards: CREATED_CARDS })
    report('Criar um card, sem áudio', 200, ms)
  } finally {
    for (const { path } of listCards()) if (!before.has(path)) rmSync(join(vault, path))
  }
  writeFileSync(marker, signature)
}
