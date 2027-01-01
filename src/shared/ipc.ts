export const IPC_CHANNELS = {
  getVaultsState: 'vaults:get-state',
  vaultsStateChanged: 'vaults:state-changed',
  chooseNewVaultFolder: 'vaults:choose-new-folder',
  createVault: 'vaults:create',
  openVaultFolder: 'vaults:open-folder',
  openVault: 'vaults:open',
  removeRecentVault: 'vaults:remove-recent',
  dismissVaultProblem: 'vaults:dismiss-problem',
  openBackupsFolder: 'vaults:open-backups-folder',
  listProblems: 'problems:list',
  openProblemLocation: 'problems:open-location',
  rebuildIndex: 'problems:rebuild-index',
  getTheme: 'theme:get',
  changeTheme: 'theme:change',
  themeChanged: 'theme:changed',
  getLanguage: 'language:get',
  changeLanguage: 'language:change',
  languageChanged: 'language:changed',
  chooseAudio: 'audio:choose',
  dropAudio: 'audio:drop',
  listStories: 'stories:list',
  showTodayStories: 'stories:today',
  showStory: 'stories:show',
  createStory: 'stories:create',
  editStory: 'stories:edit',
  deleteStory: 'stories:delete',
  markPart: 'stories:mark-part',
  changeStoryStatus: 'stories:change-status',
  listHighlights: 'highlights:list',
  createHighlight: 'highlights:create',
  listStickies: 'notes:list-stickies',
  createSticky: 'notes:create-sticky',
  editNote: 'notes:edit',
  deleteNote: 'notes:delete',
  showFontSize: 'reading:show-font-size',
  changeFontSize: 'reading:change-font-size',
  showNotesVisibility: 'reading:show-notes-visibility',
  saveNotesVisibility: 'reading:save-notes-visibility',
  listDecks: 'decks:list',
  showDeck: 'decks:show',
  createDeck: 'decks:create',
  editDeck: 'decks:edit',
  deleteDeck: 'decks:delete',
  createCard: 'cards:create',
  editCard: 'cards:edit',
  listClipSources: 'cards:list-clip-sources',
  moveCard: 'cards:move',
  deleteCard: 'cards:delete',
  showReview: 'review:show',
  answerCard: 'review:answer-card',
  undoAnswer: 'review:undo-answer',
  listSessions: 'listening:list',
  showListeningSummary: 'listening:show-summary',
  createSession: 'listening:create',
  editSession: 'listening:edit',
  deleteSession: 'listening:delete',
  findInVault: 'search:find',
  locateInText: 'search:locate',
  openLink: 'links:open',
} as const

/** Posições no texto renderizado. `end` não entra no trecho. */
export interface TextRange {
  start: number
  end: number
}

export interface VaultSummary {
  path: string
  name: string
}

export interface VaultProgress {
  phase: 'copying' | 'reading' | 'scheduling'
  done: number
  total: number
}

export type VaultOpenFailure =
  | 'folder-missing'
  /** Fica na pasta das cópias de segurança. */
  | 'backup-copy'
  | 'not-a-vault'
  | 'git-conflict'
  | 'newer-format'
  | 'invalid-settings'
  | 'unreadable'
  | 'unexpected'

export interface VaultOpenProblem extends VaultSummary {
  reason: VaultOpenFailure
  /** Campo do `mairu.json` ou código do erro, quando ajuda. */
  detail: string | null
}

/** As cópias de segurança do vault aberto (RN-87). */
export interface BackupState {
  /** A mais recente, no relógio desta máquina e sem fuso, como `2026-12-31T08:15:30`. */
  lastAt: string | null
  /** Por que a última tentativa falhou. */
  failure: string | null
}

export interface VaultsState {
  /** O vault aberto. Só um por vez (RN-46). */
  current: VaultSummary | null
  opening: VaultSummary | null
  /** Andamento da leitura, ao abrir ou ao buscar mudanças feitas por fora. */
  progress: VaultProgress | null
  /** A última falha ao abrir. */
  problem: VaultOpenProblem | null
  /** O último usado primeiro. */
  recent: VaultSummary[]
  /** `null` sem vault aberto. */
  backup: BackupState | null
  /** Muda sempre que os itens do vault aberto podem ter mudado, no app ou por fora. */
  contentVersion: number
}

/** Um arquivo que o app não consegue usar (RN-52). */
export interface FileProblem {
  /** Relativo ao vault. Pode ser uma pasta que não pôde ser lida. */
  path: string
  reason:
    | 'git-conflict'
    | 'invalid-encoding'
    | 'invalid-frontmatter'
    | 'invalid-json'
    | 'invalid-field'
    | 'invalid-marker'
    | 'ambiguous-text'
    | 'duplicate-id'
    | 'newer-format'
    | 'missing'
    | 'unreadable'
  /** Campo, id ou código do erro, quando ajuda. */
  detail: string | null
  /** Só no histórico, a partir de 1. */
  line?: number
  /** Em `duplicate-id`, os outros arquivos com o mesmo id. Vazio se ele se repete no próprio arquivo. */
  sameId: string[]
}

export type CreateVaultOutcome =
  | { status: 'created' }
  | { status: 'refused'; reason: 'empty-name' | 'folder-missing' | 'folder-occupied' | 'already-a-vault' }

export interface DeckSummary {
  id: string
  name: string
  cards: number
  /** As histórias ligadas que existem no vault. */
  stories: { id: string; title: string }[]
}

/** Um pedaço de um áudio, em segundos. */
export interface Clip {
  start: number
  end: number
}

export interface CardContent {
  front: string
  back: string
  /** Caminho dentro do vault. */
  audio: string | null
  /** O trecho que o card toca. `null` toca o áudio inteiro. */
  clip: Clip | null
  /** O arquivo tem um trecho que não vale para o áudio (RN-70). */
  clipIgnored: boolean
}

export interface CardDetails extends CardContent {
  id: string
  /** Devolva ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
}

export interface DeckDetails {
  id: string
  revision: string
  name: string
  description: string
  /** Também os de histórias que não existem. Devolva-os ao salvar, para não perder a ligação. */
  storyIds: string[]
  /** As histórias ligadas que existem (RN-11). */
  stories: { id: string; title: string }[]
  cards: CardDetails[]
}

/** Um arquivo escolhido na janela do sistema. A tela não recebe o caminho dele. */
export interface ChosenAudio {
  id: string
  name: string
}

/** O que aconteceu com um arquivo solto em uma área de áudio. */
export type DropAudioOutcome =
  | { status: 'chosen'; audio: ChosenAudio }
  | { status: 'refused'; reason: 'folder' | 'missing' | 'unsupported' }

export type AudioChange = { type: 'keep' } | { type: 'remove' } | { type: 'replace'; chosenId: string }

/** `use` aponta para um áudio que já está no vault. Sem `clip`, o card toca o áudio inteiro. */
export type CardAudioChange = AudioChange | { type: 'use'; path: string; clip: Clip | null }

/** Um áudio de uma história ligada ao deck, de onde um card pode tirar um trecho. */
export interface ClipSource {
  path: string
  storyTitle: string
  /** A posição da parte, ou `null` se o áudio é o da história inteira. */
  part: number | null
}

export interface DeckInput {
  name: string
  description: string
  /** Ids das histórias ligadas. */
  stories: string[]
}

export interface CardText {
  front: string
  back: string
}

/** Um arquivo impediu a ação. Nada foi gravado. */
export type BlockedByFile =
  | { status: 'changed-outside' }
  /** `path` é o arquivo com problema, relativo ao vault. */
  | { status: 'problem'; path: string; reason: string }

export type DeckRefusal =
  | {
      status: 'refused'
      reason: 'empty-name' | 'empty-card' | 'marker-in-text' | 'audio-missing' | 'audio-unsupported' | 'invalid-clip'
    }
  | BlockedByFile

export type SaveOutcome = { status: 'saved'; id: string } | DeckRefusal
export type MoveOutcome = { status: 'moved' } | BlockedByFile
export type DeleteOutcome = { status: 'deleted' } | BlockedByFile

/** Não iniciada, em andamento ou concluída (RN-02). */
export type StoryStatus = 'new' | 'reading' | 'finished'

export interface StorySummary {
  id: string
  title: string
  status: StoryStatus
  /** Se cada parte está lida, na ordem de leitura. */
  read: boolean[]
  /** Posição da primeira parte não lida. `null` se todas estão lidas. */
  currentPart: number | null
}

/** Um trecho de texto e onde estão nele as palavras procuradas. */
export interface Excerpt {
  text: string
  matches: TextRange[]
}

export type SearchResult =
  /** `part` é a posição da parte com o texto, ou `null` se ele está no título. */
  | { type: 'story'; id: string; title: Excerpt; text: Excerpt | null; part: number | null }
  /** `id` é o da história, e `part`, a posição da parte traduzida. */
  | { type: 'translation'; id: string; title: Excerpt; text: Excerpt; part: number }
  | { type: 'card'; id: string; title: Excerpt; text: Excerpt | null; deckId: string; deckName: string }
  | { type: 'deck'; id: string; title: Excerpt; text: Excerpt | null }
  | { type: 'note'; id: string; title: Excerpt; text: null; storyId: string; storyTitle: string; sticky: boolean }

export interface SearchGroup {
  /** `open` traz as partes, as traduções e as notas da história aberta. */
  type: 'open' | SearchResult['type']
  /** Quantos existem, também os que passaram do limite. */
  total: number
  results: SearchResult[]
}

export interface TodayStories {
  /** A história recomendada (RN-07). `null` se o vault não tem histórias. */
  recommended: StorySummary | null
  /** Todas as demais, na ordem da lista. */
  others: StorySummary[]
}

export interface StoryPart {
  /** `null` se a parte ainda não tem marcador no arquivo. */
  id: string | null
  text: string
  /** Caminho dentro do vault. */
  audio: string | null
  /** `null` se a parte não tem (RN-64). */
  translation: string | null
}

/** Quantos grifos uma parte tem, com e sem nota. */
export interface PartHighlights {
  withNote: number
  withoutNote: number
}

export interface StoryDetails extends StorySummary {
  /** Devolva ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
  /** Devolva ao salvar ou excluir. `null` se a história não tem o arquivo das traduções. */
  translationRevision: string | null
  /** Devolva ao marcar uma parte ou mudar o estado, para não gravar um evento a mais. */
  progressVersion: string
  audio: string | null
  parts: StoryPart[]
  /** Quantos grifos e post-its ela tem. */
  notes: number
  /** Os grifos de cada parte, na ordem de `parts`. */
  partHighlights: PartHighlights[]
  /** Os decks ligados a ela, em ordem alfabética (RN-11). */
  decks: Pick<DeckSummary, 'id' | 'name' | 'cards'>[]
}

export interface StoryInput {
  title: string
  audio: AudioChange
  /** Na ordem de leitura. O `id` é `null` nas partes novas. */
  parts: { id: string | null; text: string; audio: AudioChange; translation: string }[]
}

export type StoryRefusal =
  | {
      status: 'refused'
      reason:
        | 'empty-title'
        | 'no-parts'
        | 'empty-part'
        | 'marker-in-text'
        | 'audio-missing'
        | 'audio-unsupported'
        /** A história foi gravada, e a tradução não. */
        | 'translation-not-saved'
    }
  | BlockedByFile

export type SaveStoryOutcome = { status: 'saved'; id: string } | StoryRefusal

/** Os arquivos da história como a tela os recebeu, para salvar ou excluir. */
export type StoryVersions = Pick<StoryDetails, 'id' | 'revision' | 'translationRevision'>
/** A história como a tela a recebeu. */
export type SeenStory = Pick<StoryDetails, 'id' | 'revision' | 'progressVersion'>
/** Começar, concluir, reabrir e reler (RN-03 a RN-05). */
export type StoryStatusChange = 'start' | 'finish' | 'reopen' | 'reread'
export type StudyStoryOutcome = { status: 'saved' } | BlockedByFile

/** O texto renderizado de uma parte, como a tela o mostra. */
export interface RenderedPart {
  partId: string
  text: string
}

export interface HighlightDetails {
  id: string
  /** Devolva ao salvar ou excluir, para não passar por cima de uma mudança feita por fora. */
  revision: string
  partId: string
  quote: string
  /** Em Markdown. Vazia em um grifo sem nota (RN-30). */
  note: string
  /** Onde o trecho está no texto enviado. `null` se ele não foi encontrado. */
  range: TextRange | null
}

/** Um post-it geral da história. */
export interface StickyDetails {
  id: string
  /** Devolva ao salvar ou excluir, para não passar por cima de uma mudança feita por fora. */
  revision: string
  /** Em Markdown. Nunca vazio. */
  text: string
}

export interface HighlightInput {
  storyId: string
  /** A `revision` da história que a tela mostra. */
  revision: string
  /** A posição da parte na história. */
  position: number
  /** O texto renderizado da parte. */
  text: string
  range: TextRange
  note: string
}

export type SaveNoteOutcome =
  | { status: 'saved'; id: string }
  | { status: 'refused'; reason: 'empty-selection' | 'empty-note' | 'overlap' | 'marker-in-text' }
  | BlockedByFile

/** `system` acompanha o tema do computador. */
export type Theme = 'light' | 'dark' | 'system'

export interface ThemeState {
  /** A escolha. */
  theme: Theme
  /** O que está na tela. */
  dark: boolean
}

/** Os idiomas da interface (RN-57). */
export type Language = 'pt-BR' | 'en' | 'es' | 'ja'

export type LanguageChoice = Language | 'system'

export interface LanguageState {
  /** A escolha. */
  choice: LanguageChoice
  /** O que está na tela. */
  language: Language
}

export type FontSizeChange = 'increase' | 'decrease' | 'reset'

export interface FontSizeState {
  /** Em px. */
  size: number
  canIncrease: boolean
  canDecrease: boolean
}

/** Título e link vazios contam como ausentes, mas um dos dois é obrigatório (RN-37). */
export interface SessionInput {
  /** Como `2026-12-28`. */
  date: string
  title: string
  link: string
  minutes: number
  /** De 1 a 5. */
  comprehension: number
  /** O que ficou na cabeça. */
  notes: string
}

export interface SessionDetails {
  id: string
  /** Devolva ao salvar, para não gravar por cima de uma mudança feita por fora. */
  revision: string
  date: string
  title: string | null
  link: string | null
  minutes: number
  comprehension: number
  notes: string
}

export type SaveSessionOutcome =
  | { status: 'saved'; id: string }
  | {
      status: 'refused'
      reason:
        | 'empty-session'
        | 'invalid-link'
        | 'invalid-minutes'
        | 'invalid-comprehension'
        | 'invalid-date'
        | 'future-date'
        | 'marker-in-text'
    }
  | BlockedByFile

export interface PeriodSummary {
  /** O primeiro e o último dia. */
  start: string
  end: string
  minutes: number
  /** Cada card conta uma vez por dia (RN-42). */
  cards: number
}

export interface ListeningSummary {
  /** O dia de estudo atual. */
  today: string
  week: PeriodSummary
  month: PeriodSummary
}

/** `today` é o deck do dia, e `again`, o "Rever hoje". */
export type ReviewDeck = 'today' | 'again'

/** 1 Pular, 2 Difícil, 3 Moderado, 4 Fácil. */
export type Rating = 1 | 2 | 3 | 4

export interface ReviewCard extends CardDetails {
  /** Devolva ao responder. `null` se o card é novo. */
  lastReviewAt: string | null
}

export interface ReviewState {
  /** Quantos cards faltam em cada deck. */
  remaining: Record<ReviewDeck, number>
  /** O próximo card do deck pedido. `null` se ele acabou. */
  card: ReviewCard | null
}

/** O arquivo do histórico com problema, relativo ao vault. Nada foi gravado. */
export interface HistoryProblem {
  status: 'problem'
  path: string
  reason: string
}

export type AnswerOutcome = { status: 'saved'; answerId: string } | { status: 'changed-outside' } | HistoryProblem
export type UndoOutcome = { status: 'undone' } | HistoryProblem

/** O que a tela enxerga em `window.mairu`. */
export interface MairuApi {
  vaults: {
    getState(): Promise<VaultsState>
    /** Devolve a função que cancela o aviso. */
    onStateChanged(listener: (state: VaultsState) => void): () => void
    /** Pergunta onde criar o vault. `null` se o usuário cancelar. */
    chooseNewFolder(): Promise<string | null>
    /** Cria na última pasta escolhida e abre. */
    create(name: string): Promise<CreateVaultOutcome>
    /** Pergunta a pasta e a abre. */
    openFolder(): Promise<void>
    /** Abre um vault recente ou tenta de novo o que falhou. */
    open(path: string): Promise<void>
    /** Só tira da lista (RN-53). */
    removeRecent(path: string): Promise<void>
    dismissProblem(): Promise<void>
    /** Mostra as cópias do vault aberto, ou as de todos, no gerenciador de arquivos. `false` se não conseguir. */
    openBackupsFolder(which: 'current' | 'all'): Promise<boolean>
  }
  /** Os arquivos com problema do vault aberto (RF-52, RF-53). */
  problems: {
    list(): Promise<FileProblem[]>
    /** Mostra no gerenciador de arquivos um arquivo da lista. `false` se não conseguir. */
    openLocation(path: string): Promise<boolean>
    /** Lê o vault inteiro de novo, sem mudar nenhum arquivo dele. `false` se não conseguir. */
    rebuildIndex(): Promise<boolean>
  }
  audio: {
    /** Pergunta qual áudio usar. `null` se o usuário cancelar. Só é copiado ao salvar o item. */
    choose(): Promise<ChosenAudio | null>
    /** Escolhe o arquivo que o usuário soltou na janela. Também só é copiado ao salvar. */
    drop(file: File): Promise<DropAudioOutcome>
  }
  stories: {
    /** Em andamento primeiro e concluídas no fim. */
    list(): Promise<StorySummary[]>
    /** O que o painel mostra. */
    today(): Promise<TodayStories>
    /** `null` se a história não existe mais. */
    show(id: string): Promise<StoryDetails | null>
    create(input: StoryInput): Promise<SaveStoryOutcome>
    /** `texts` traz todas as partes que já têm id, para reencontrar os grifos (RN-32). */
    edit(story: StoryVersions, input: StoryInput, texts: RenderedPart[]): Promise<SaveStoryOutcome>
    /** Exclui também a tradução e as notas. `notes` é a quantidade mostrada na confirmação (RN-06). */
    delete(story: StoryVersions, notes: number): Promise<DeleteOutcome>
    /** Marca ou desmarca como lida a parte que está em `position`. */
    markPart(story: SeenStory, position: number, read: boolean): Promise<StudyStoryOutcome>
    changeStatus(story: SeenStory, change: StoryStatusChange): Promise<StudyStoryOutcome>
  }
  highlights: {
    /** Na ordem do texto, com os que perderam o trecho no fim. */
    list(storyId: string, texts: RenderedPart[]): Promise<HighlightDetails[]>
    create(input: HighlightInput): Promise<SaveNoteOutcome>
  }
  /** Os post-its da história e a nota de um grifo. */
  notes: {
    /** Do mais antigo ao mais novo. */
    listStickies(storyId: string): Promise<StickyDetails[]>
    createSticky(storyId: string, text: string): Promise<SaveNoteOutcome>
    edit(id: string, revision: string, text: string): Promise<SaveNoteOutcome>
    delete(id: string, revision: string): Promise<DeleteOutcome>
  }
  /** O tema do app nesta máquina (RF-42). */
  theme: {
    get(): Promise<ThemeState>
    /** Vale na hora. `false` se a escolha não pôde ser guardada. */
    change(theme: Theme): Promise<boolean>
    onChanged(listener: (state: ThemeState) => void): () => void
  }
  /** O idioma da interface, que não tem relação com o idioma estudado (RN-57). */
  language: {
    get(): Promise<LanguageState>
    /** Vale na hora. `false` se a escolha não pôde ser guardada. */
    change(choice: LanguageChoice): Promise<boolean>
    onChanged(listener: (state: LanguageState) => void): () => void
  }
  /** Escolhas de leitura desta máquina. */
  reading: {
    showFontSize(): Promise<FontSizeState>
    changeFontSize(change: FontSizeChange): Promise<FontSizeState>
    /** Se a coluna de notas aparece ao lado do texto. */
    showNotesVisibility(): Promise<boolean>
    saveNotesVisibility(visible: boolean): Promise<void>
  }
  decks: {
    list(): Promise<DeckSummary[]>
    /** `null` se o deck não existe mais. */
    show(id: string): Promise<DeckDetails | null>
    create(input: DeckInput): Promise<SaveOutcome>
    edit(id: string, revision: string, input: DeckInput): Promise<SaveOutcome>
    /** Exclui também os cards. `cards` é a quantidade mostrada na confirmação (RN-15). */
    delete(id: string, cards: number): Promise<DeleteOutcome>
  }
  cards: {
    create(deckId: string, text: CardText, audio: CardAudioChange): Promise<SaveOutcome>
    edit(id: string, revision: string, text: CardText, audio: CardAudioChange): Promise<SaveOutcome>
    /** Os áudios das histórias ligadas ao deck de um card, ou ao que vai receber um novo. */
    listClipSources(owner: { type: 'card' | 'deck'; id: string }): Promise<ClipSource[]>
    /** O histórico e o vencimento continuam os mesmos (RN-62). */
    move(id: string, revision: string, deckId: string): Promise<MoveOutcome>
    delete(id: string, revision: string): Promise<DeleteOutcome>
  }
  review: {
    show(deck: ReviewDeck): Promise<ReviewState>
    answerCard(cardId: string, lastReviewAt: string | null, rating: Rating): Promise<AnswerOutcome>
    undoAnswer(answerId: string): Promise<UndoOutcome>
  }
  listening: {
    /** Da mais recente à mais antiga. */
    list(): Promise<SessionDetails[]>
    /** `null` se não há vault aberto. */
    showSummary(): Promise<ListeningSummary | null>
    create(input: SessionInput): Promise<SaveSessionOutcome>
    edit(id: string, revision: string, input: SessionInput): Promise<SaveSessionOutcome>
    delete(id: string, revision: string): Promise<DeleteOutcome>
  }
  /** A busca no vault inteiro. */
  search: {
    /** Os resultados da história aberta vêm primeiro. Só os grupos com resultado aparecem. */
    find(search: string, openStoryId: string | null): Promise<SearchGroup[]>
    /** Onde as palavras procuradas estão em um texto da tela. */
    locate(search: string, text: string): Promise<TextRange[]>
  }
  links: {
    /** Abre no navegador do sistema, só `http` e `https` (RN-44). */
    open(link: string): Promise<void>
  }
}
