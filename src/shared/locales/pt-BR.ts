import { createFormat } from './format'

const format = createFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const { number, plural, count } = format

const cards = (cards: number) => count(cards, { one: 'card', other: 'cards' })
const parts = (parts: number) => count(parts, { one: 'parte', other: 'partes' })
const trash = 'para a lixeira do sistema'
/** Um motivo técnico entre parênteses, quando há. */
const aside = (detail: string | null) => (detail ? ` (${detail})` : '')
const suffix = (owner?: string) => (owner ? ` ${owner}` : '')

/**
 * Os textos em português, que definem as chaves de todos os idiomas. Uma frase com número ou nome é uma
 * função, porque a ordem das palavras muda de um idioma para outro.
 */
export const ptBR = {
  format,
  /** Os dias da semana, a partir de segunda. */
  weekDays: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],

  common: {
    cancel: 'Cancelar',
    close: 'Fechar',
    create: 'Criar',
    save: 'Salvar',
    delete: 'Excluir',
    name: 'Nome',
    movedToTrash: `Ele vai ${trash}.`,
    position: (position: number, total: number) => `${number(position)} de ${number(total)}`,
    markdownHint: 'Aceita Markdown. Ctrl + Enter salva.',
    showMore: (rest: string) => `Mostrar mais (${rest})`,
    linkFailed: '(não foi possível abrir o link)',
    appDataError: 'Não foi possível ler os dados do app. Feche-o e abra de novo.',
  },

  filters: {
    found: (found: number, total: string) => `${number(found)} de ${total}`,
    nothingWith: (search: string) => `Nada encontrado com “${search}”.`,
    nothing: 'Nada encontrado com estes filtros.',
    clear: 'Limpar filtros',
  },

  search: {
    title: 'Buscar no vault',
    field: 'Palavra ou frase',
    results: 'Resultados',
    hint: 'Procure em histórias, traduções, cards, decks e notas.',
    nothing: (search: string) => `Nada encontrado com “${search}”.`,
    error: 'Não foi possível buscar. Feche o app e abra de novo.',
    note: 'Nota',
    groups: { open: 'Nesta história', story: 'Histórias', translation: 'Traduções', card: 'Cards', deck: 'Decks', note: 'Notas' },
    translationOf: (position: number) => `Tradução da parte ${position}`,
  },

  files: {
    saveBlocked: (path: string) => `Nada foi gravado: o arquivo ${path} tem um problema. Corrija-o e tente de novo.`,
    saveChanged: 'O arquivo mudou fora do app, e nada foi gravado. Copie o seu texto, cancele e abra de novo.',
    deleteBlocked: (path: string) => `Nada foi excluído: o arquivo ${path} tem um problema. Corrija-o e tente de novo.`,
    deleteChanged: 'Algo mudou fora do app, e nada foi excluído. Confira e tente de novo.',
    saveError: 'Não foi possível salvar. Confira se há espaço no disco e se você pode gravar na pasta do vault.',
    deleteError: 'Não foi possível mover para a lixeira. Nada foi excluído.',
    moveBlocked: (path: string) => `O card não foi movido: o arquivo ${path} tem um problema. Corrija-o e tente de novo.`,
    moveChanged: 'Algo mudou fora do app, e o card não foi movido. Confira e tente de novo.',
    moveError: 'Não foi possível mover o card. Confira se você pode gravar na pasta do vault.',
  },

  unsaved: {
    title: 'Sair sem salvar?',
    closeTitle: 'Fechar sem salvar?',
    description: 'As mudanças desta tela serão perdidas.',
    closeDescription: 'As mudanças da tela aberta serão perdidas.',
    stay: 'Continuar editando',
    leave: 'Sair sem salvar',
    close: 'Fechar sem salvar',
  },

  navigation: {
    label: 'Principal',
    home: 'Início',
    review: 'Revisar',
    stories: 'Histórias',
    decks: 'Decks',
    listening: 'MAR',
    settings: 'Ajustes',
  },

  shortcuts: {
    title: 'Atalhos do teclado',
    general: 'Geral',
    browsing: 'Ao folhear um deck',
    story: 'Na história',
    actions: {
      search: 'Buscar no vault',
      replay: 'Repetir o áudio',
      edit: 'Editar o card ou a história',
      help: 'Mostrar esta lista',
      rate: 'Responder',
      browse: 'Card anterior e próximo',
      fontSize: 'Diminuir e aumentar a fonte',
      translation: 'Mostrar ou esconder a tradução',
      resetFont: 'Voltar a fonte ao tamanho padrão',
    },
  },

  audio: {
    group: (owner?: string) => `Áudio${suffix(owner)}`,
    current: (name: string) => `Áudio: ${name}`,
    dropHint: 'Arraste o áudio aqui ou',
    clickHint: 'clique para escolher',
    formats: 'Opcional: MP3, M4A, OGG, OPUS, WAV ou FLAC',
    choose: (owner?: string) => `Escolher áudio${suffix(owner)}`,
    replace: (owner?: string) => `Trocar áudio${suffix(owner)}`,
    remove: (owner?: string) => `Remover áudio${suffix(owner)}`,
    chooseError: 'Não foi possível escolher o áudio.',
    dropToAttach: 'Solte para anexar',
    dropToReplace: 'Solte para trocar',
    dropRefusals: {
      'many-files': 'Solte um arquivo por vez.',
      folder: 'Solte um arquivo de áudio, e não uma pasta.',
      missing: 'O arquivo não foi encontrado. Tente de novo ou use o botão de escolher.',
      unsupported: 'Este tipo de arquivo não é aceito. Use MP3, M4A, OGG, OPUS, WAV ou FLAC.',
    },
    play: (label: string) => `Tocar ${label}`,
    pause: (label: string) => `Pausar ${label}`,
    seek: (label: string) => `Posição do ${label}`,
    speed: (label: string) => `Velocidade do ${label}`,
    time: (time: string, duration: string) => `${time} de ${duration}`,
    playError: 'Áudio não encontrado ou inválido.',
    dialogTitle: 'Escolha o áudio',
    dialogButton: 'Usar este áudio',
    fileType: 'Áudio',
    /** Os nomes de cada player, usados em `play`, `pause`, `seek` e `speed`. */
    ofCard: 'áudio do card',
    ofCardAt: (position: number) => `áudio do card ${position}`,
    ofPart: (position: number) => `áudio da parte ${position}`,
    ofStory: 'áudio da história',
    /** O `owner` de um campo de áudio. */
    storyOwner: 'da história',
    partOwner: (position: number) => `da parte ${position}`,
  },

  /** O trecho de um áudio, no formulário do card. */
  clip: {
    use: 'Usar trecho de um áudio',
    title: 'Trecho de um áudio',
    source: 'Áudio de onde tirar o trecho',
    choose: 'Escolha um áudio',
    ofCard: 'Áudio atual do card',
    ofStory: (story: string) => `${story}: história inteira`,
    ofPart: (story: string, position: number) => `${story}: parte ${position}`,
    player: 'áudio inteiro',
    start: 'Início',
    end: 'Fim',
    atStart: 'do começo',
    atEnd: 'até o final',
    markStart: 'Marcar início',
    markEnd: 'Marcar fim',
    startEarlier: 'Início 0,1 s antes',
    startLater: 'Início 0,1 s depois',
    endEarlier: 'Fim 0,1 s antes',
    endLater: 'Fim 0,1 s depois',
    listen: 'Ouvir trecho',
    remove: 'Remover trecho',
    hint: 'Toque o áudio e marque onde o trecho começa e termina. Sem marcar, o card usa o áudio inteiro.',
    ignored: 'O trecho gravado não vale para este áudio, e o card toca o áudio inteiro. Marque de novo ou remova o trecho.',
    nothing: 'Nenhum áudio para usar. Ligue a este deck uma história com áudio, em “Editar deck”.',
    saveFirst: 'Para marcar um trecho do arquivo que você acabou de escolher, salve o card e edite-o de novo.',
    loadError: 'Não foi possível ler os áudios das histórias.',
    range: (start: string, end: string) => `trecho de ${start} a ${end}`,
  },

  dashboard: {
    title: 'Bom estudo!',
    decksDescription: 'Crie e edite seus decks e cards.',
    openDecks: 'Ver decks',
  },

  vaults: {
    welcome: 'Vamos começar?',
    welcomeDescription: 'Cada idioma fica em um vault, uma pasta no seu computador.',
    create: 'Criar vault',
    openFolder: 'Abrir pasta',
    recent: 'Recentes',
    removeRecent: (name: string) => `Remover ${name} da lista`,
    removeRecentHint: 'Remover da lista. A pasta não é apagada.',
    newTitle: 'Novo vault',
    namePlaceholder: 'Ex.: Inglês',
    chooseFolder: 'Escolher pasta',
    folderHint: 'Os arquivos ficam direto na pasta escolhida, que precisa estar vazia.',
    folderRequired: 'Escolha a pasta do vault.',
    createError: 'Não foi possível criar o vault nesta pasta. Confira se você pode gravar nela.',
    refusals: {
      'empty-name': 'Escreva um nome para o vault.',
      'folder-missing': 'A pasta escolhida não existe mais. Escolha outra.',
      'folder-occupied': 'A pasta já tem outros arquivos. Escolha uma pasta vazia.',
      'already-a-vault': 'Esta pasta já é um vault. Use “Abrir pasta” para abri-la.',
    },
    newFolderDialogTitle: 'Escolha a pasta do novo vault',
    newFolderDialogButton: 'Usar esta pasta',
    openDialogTitle: 'Abrir vault',
    current: (name: string) => `Vault: ${name}`,
    opened: 'Vault aberto',
    switch: 'Trocar de vault',
    switchTo: 'Trocar para',
    opening: (name: string) => `Abrindo “${name}”`,
    checking: 'Verificando os arquivos…',
    phases: {
      copying: 'Copiando os arquivos',
      reading: 'Lendo os arquivos',
      scheduling: 'Calculando as revisões',
    },
    progress: (phase: string, done: number, total: number) => `${phase}: ${number(done)} de ${number(total)}`,
    openFailed: (name: string) => `Não foi possível abrir “${name}”`,
    tryAgain: 'Tentar de novo',
    dismissProblem: 'Fechar aviso',
    problems: {
      'folder-missing': () =>
        'A pasta não foi encontrada. Se ela fica em um pendrive ou outro disco, conecte-o e tente de novo.',
      'backup-copy': () =>
        'Esta pasta é uma cópia de segurança, e abri-la aqui mudaria a cópia. Copie-a para outro lugar, como Documentos, e abra a nova.',
      'not-a-vault': () => 'Esta pasta não é um vault: falta o arquivo mairu.json.',
      'git-conflict': () => 'O arquivo mairu.json tem um conflito do git. Resolva o conflito e tente de novo.',
      'newer-format': () => 'Este vault foi criado por uma versão mais nova do Mairú. Atualize o app para abri-lo.',
      'invalid-settings': (detail: string | null) =>
        `O arquivo mairu.json tem um erro${detail ? ` no campo ${detail}` : ''}. Corrija-o e tente de novo.`,
      unreadable: (detail: string | null) => `O arquivo mairu.json não pôde ser lido${aside(detail)}.`,
      unexpected: (detail: string | null) => `Algo deu errado${detail ? `: ${detail}` : '.'}`,
    },
  },

  settings: {
    title: 'Ajustes',
    appearance: 'Aparência',
    appearanceDescription: 'A escolha vale para todos os vaults e continua ao reabrir o app.',
    theme: 'Tema',
    themes: { light: 'Claro', dark: 'Escuro', system: 'Igual ao sistema' },
    toLight: 'Mudar para o tema claro',
    toDark: 'Mudar para o tema escuro',
    themeNotSaved: 'O tema mudou, mas a escolha não foi salva. Confira o espaço em disco e escolha de novo.',
    language: 'Idioma',
    languageDescription: 'Só muda os textos do app. As suas histórias, notas e cards continuam como estão. O campo de data do MAR muda ao reabrir o app.',
    systemLanguage: 'Igual ao sistema',
    languageNotSaved: 'O idioma mudou, mas a escolha não foi salva. Confira o espaço em disco e escolha de novo.',
  },

  backups: {
    title: 'Cópias de segurança',
    description:
      'Uma vez por dia, o app copia os textos e o histórico deste vault para outra pasta deste computador e guarda as 7 cópias mais recentes. Os áudios não entram.',
    last: 'Última cópia',
    first: 'Fazendo a primeira…',
    none: 'Nenhuma ainda',
    openFolder: 'Abrir pasta das cópias',
    openFolderError: 'Não foi possível abrir a pasta das cópias. Tente de novo.',
    failed: (reason: string) =>
      `A cópia de segurança não foi feita. O vault e as cópias anteriores continuam como estavam, e o app tenta de novo na próxima vez que abrir este vault. Motivo: ${reason}`,
    restoreTitle: 'Como restaurar',
    restoreSteps: [
      'Copie a pasta da data que você quer para outro lugar, como Documentos.',
      'Se ainda tiver o vault antigo, copie a pasta “audio” dele para dentro da nova.',
      'No menu do vault, use “Abrir pasta” e escolha a pasta nova.',
    ],
  },

  problems: {
    title: 'Arquivos com problema',
    description:
      'O app deixa de fora o que não consegue ler e nunca corrige um arquivo sozinho. Depois de corrigir, volte a esta janela, e ele sai da lista.',
    none: 'Nenhum problema encontrado.',
    count: (files: number) => count(files, { one: 'arquivo com problema', other: 'arquivos com problema' }),
    showAll: 'Mostrar todos',
    noticeDescription: 'O resto do vault funciona normalmente.',
    open: 'Ver problemas',
    atLine: (path: string, line: number) => `${path}, linha ${line}`,
    sameId: 'Mesmo id em:',
    openLocation: 'Abrir local',
    openLocationOf: (path: string) => `Abrir local de ${path}`,
    loadError: 'Não foi possível verificar os problemas do vault. Feche o app e abra de novo.',
    locationError: 'Não foi possível abrir o local. O arquivo pode ter sido movido ou excluído.',
    index: 'Índice',
    indexDescription:
      'Se uma lista ou um vencimento parecer errado, o app pode ler o vault inteiro de novo. Nenhum arquivo dele muda.',
    rebuild: 'Refazer o índice',
    rebuilding: 'Refazendo o índice…',
    rebuilt: 'Índice refeito.',
    rebuildError:
      'Não foi possível refazer o índice. Os arquivos do vault não mudaram. Confira o espaço em disco e tente de novo.',
    /** O motivo em linguagem simples, e o que fazer. */
    reasons: {
      'git-conflict': () =>
        'O git não conseguiu juntar duas mudanças deste arquivo. Abra-o, escolha o que fica e apague as linhas que começam com <<<<<<<, ======= e >>>>>>>.',
      /** O id repetido está no mesmo arquivo. */
      'duplicate-id': (detail: string | null) =>
        `Duas partes desta história têm o mesmo id${aside(detail)}. Troque o id de uma delas.`,
      'invalid-encoding': () =>
        'O arquivo não está em UTF-8. Abra-o em um editor de texto e salve com essa codificação.',
      'invalid-frontmatter': () =>
        'O cabeçalho do arquivo, entre as linhas ---, está incompleto ou com erro. Corrija-o em um editor de texto.',
      'invalid-json': () => 'O conteúdo não está no formato JSON. Corrija-o em um editor de texto.',
      'invalid-field': (detail: string | null) =>
        `O campo ${detail ? `“${detail}” ` : ''}falta ou tem um valor que o app não entende. Corrija-o em um editor de texto.`,
      'invalid-marker': (detail: string | null) =>
        `O marcador de uma parte da história está com erro${detail ? `: ${detail}` : ''}. Corrija-o em um editor de texto.`,
      'ambiguous-text': () =>
        'O app não consegue ler este conteúdo sem risco de mudá-lo. Confira-o em um editor de texto.',
      'newer-format': () => 'O arquivo foi criado por uma versão mais nova do Mairú. Atualize o app para usá-lo.',
      missing: () => 'O arquivo sumiu enquanto o app o lia. Volte a esta janela para o app conferir de novo.',
      unreadable: (detail: string | null) =>
        `O arquivo ou a pasta não pôde ser lido${aside(detail)}. Confira se você tem permissão e se outro programa não o está usando.`,
    },
    duplicateInOtherFile:
      'Outro arquivo tem o mesmo id, e o app não sabe qual usar. Fique com um deles e tire os outros da pasta do vault.',
  },

  review: {
    label: 'Revisão',
    decks: { today: 'Deck do dia', again: 'Rever hoje' },
    dueToday: (cards: number) => `${plural(cards, { one: 'card', other: 'cards' })} para revisar hoje`,
    start: 'Revisar agora',
    nothing: 'Nada para revisar agora.',
    skipped: (cards: number) => plural(cards, { one: 'card pulado', other: 'cards pulados' }),
    startSkipped: 'Rever',
    close: 'Fechar revisão',
    undo: 'Desfazer última resposta',
    progress: 'Progresso da sessão',
    front: 'Frente',
    back: 'Verso',
    audioOnly: 'Só áudio',
    noBack: 'Sem verso',
    showBack: 'Mostrar verso',
    spaceKey: 'espaço',
    answers: 'Respostas',
    /** RN-16 */
    ratings: {
      1: { name: 'Pular', meaning: 'Não lembrei' },
      2: { name: 'Difícil', meaning: 'Lembrei com muito esforço' },
      3: { name: 'Moderado', meaning: 'Lembrei com algum esforço' },
      4: { name: 'Fácil', meaning: 'Lembrei na hora' },
    },
    /** RN-17 */
    hardHint: 'Difícil também é ter lembrado. Se você esqueceu, use Pular.',
    loadError: 'Não foi possível ler os cards da revisão. Feche o app e abra de novo.',
    answerChanged: 'O card mudou ou já foi respondido em outro lugar, e esta resposta não foi gravada.',
    finished: 'Revisão concluída',
    emptyDeck: 'Nenhum card falta neste deck',
    allDone: 'Você terminou a revisão de hoje.',
    todayDone: 'Você respondeu todos os cards de hoje.',
    todayPending: 'Ainda há cards no deck do dia.',
    reviewedCards: (cards: number) => plural(cards, { one: 'card revisado', other: 'cards revisados' }),
    pendingAgain: 'para rever hoje',
    pendingToday: 'no deck do dia',
    reviewSkipped: (cards: number) =>
      plural(cards, { one: 'Rever o pulado', other: `Rever os ${number(cards)} pulados` }),
    backHome: 'Voltar ao início',
  },

  decks: {
    title: 'Decks',
    count: (decks: number) => count(decks, { one: 'deck', other: 'decks' }),
    search: 'Procurar deck',
    storyFilter: 'História ligada',
    anyStory: 'Todos os decks',
    new: 'Novo deck',
    edit: 'Editar deck',
    delete: 'Excluir deck',
    more: 'Mais ações do deck',
    empty: 'Nenhum deck ainda',
    emptyDescription: 'Crie o primeiro para guardar seus cards.',
    back: 'Voltar para os decks',
    missing: 'Este deck não existe mais neste vault.',
    stories: 'Histórias do deck',
    description: 'Descrição (opcional)',
    linkedStories: 'Histórias ligadas (opcional)',
    loadError: 'Não foi possível ler os decks. Feche o app e abra de novo.',
    deleteTitle: (name: string) => `Excluir “${name}”?`,
    deleteDescription: (total: number) => {
      if (total === 0) return `O deck está vazio e vai ${trash}.`
      return `O deck e ${cards(total)} vão ${trash}.`
    },
    refusals: {
      'empty-name': 'Escreva um nome para o deck.',
      'empty-card': 'Escreva a frente do card ou escolha um áudio.',
      'marker-in-text':
        'A frente tem uma linha só com <!-- back -->, que o app usa para separar o verso. Tire essa linha.',
      'audio-missing': 'O áudio escolhido não existe mais. Escolha outro.',
      'audio-unsupported': 'Este tipo de áudio não é aceito. Use MP3, M4A, OGG, OPUS, WAV ou FLAC.',
      'invalid-clip': 'O fim do trecho precisa vir depois do início e dentro do áudio.',
    },
  },

  cards: {
    list: 'Cards',
    count: cards,
    search: 'Procurar card',
    new: 'Novo card',
    edit: 'Editar card',
    create: 'Criar card',
    created: (total: number) => count(total, { one: 'card criado', other: 'cards criados' }),
    editAt: (position: number) => `Editar card ${position}`,
    moreAt: (position: number) => `Mais ações do card ${position}`,
    move: 'Mover para…',
    delete: 'Excluir card',
    moveTitle: 'Mover para qual deck?',
    noOtherDeck: 'Não há outro deck neste vault. Crie um em “Decks” para mover este card.',
    noDeckFound: (search: string) => `Nenhum deck com “${search}”.`,
    moved: (deck: string) => `Movido para “${deck}”`,
    undoMove: 'Desfazer',
    deleteTitle: 'Excluir este card?',
    empty: 'Este deck ainda não tem cards',
    emptyDescription: 'Crie o primeiro em “Novo card”.',
  },

  browse: {
    back: 'Voltar para a história',
    empty: 'Este deck não tem cards.',
    previous: 'Anterior',
    next: 'Próximo',
  },

  stories: {
    title: 'Histórias',
    count: (stories: number) => count(stories, { one: 'história', other: 'histórias' }),
    parts,
    search: 'Procurar história',
    statusFilter: 'Estado',
    statusOptions: { all: 'Todas', new: 'Não iniciadas', reading: 'Em andamento', finished: 'Concluídas' },
    new: 'Nova história',
    edit: 'Editar história',
    delete: 'Excluir história',
    more: 'Mais ações da história',
    empty: 'Nenhuma história ainda',
    emptyDescription: 'Escreva ou cole a primeira. Ela não precisa de um deck.',
    createFirst: 'Criar a primeira história',
    others: 'Outras histórias',
    openAll: 'Ver todas',
    back: 'Voltar para as histórias',
    missing: 'Esta história não existe mais neste vault.',
    loadError: 'Não foi possível ler as histórias. Feche o app e abra de novo.',
    statuses: { new: 'Não iniciada', reading: 'Em andamento', finished: 'Concluída' },
    actions: { new: 'Ler', reading: 'Continuar', finished: 'Abrir história' },
    progress: (read: number, total: number) =>
      `${number(read)} de ${parts(total)} ${plural(read, { one: 'lida', other: 'lidas' })}`,
    rereadInvite: 'Que tal ler de novo?',
    allRead: 'Você leu todas as partes.',
    stoppedAt: (position: number, total: number) => `Você parou na parte ${number(position)} de ${number(total)}.`,
    unread: (unread: number) =>
      `${plural(unread, { one: 'Falta', other: 'Faltam' })} ${parts(unread)} para ler. Se concluir agora, você ainda pode reabrir a história depois.`,
    studyChanged: 'A história mudou ou já foi marcada em outro lugar, e nada foi gravado. Confira e tente de novo.',
    deleteTitle: (title: string) => `Excluir “${title}”?`,
    deleteDescription: (notes: number) => {
      const kept = 'Os decks ligados a ela continuam existindo.'
      if (notes === 0) return `A história e as suas partes vão ${trash}. ${kept}`
      return `A história, as suas partes e ${count(notes, { one: 'nota', other: 'notas' })} vão ${trash}. ${kept}`
    },
    refusals: {
      'empty-title': 'Escreva um título para a história.',
      'no-parts': 'A história precisa de pelo menos uma parte.',
      'empty-part': 'Toda parte precisa de texto ou de áudio. Preencha ou exclua a que está vazia.',
      'translation-not-saved':
        'A história foi salva, mas a tradução não. Copie a tradução, cancele e abra a história de novo.',
      'marker-in-text':
        'Um texto tem uma linha que começa com <!-- part:, que o app usa para separar as partes. Tire essa linha.',
      'audio-missing': 'Um dos áudios escolhidos não existe mais. Escolha outro.',
      'audio-unsupported': 'Um dos áudios é de um tipo não aceito. Use MP3, M4A, OGG, OPUS, WAV ou FLAC.',
    },
  },

  reading: {
    smallerFont: 'Diminuir a fonte',
    largerFont: 'Aumentar a fonte',
    fontNotSaved: 'Não foi possível guardar o tamanho da fonte.',
    showNotes: 'Mostrar as notas',
    hideNotes: 'Esconder as notas',
    showNotesWithDraft: 'Mostrar as notas: há um texto não salvo',
    notesNotSaved: 'Não foi possível guardar a escolha de mostrar as notas.',
    progress: 'Progresso',
    start: 'Começar',
    reopen: 'Reabrir',
    reread: 'Reler',
    finish: 'Concluir',
    finishTitle: 'Concluir sem ler tudo?',
    end: 'Fim da história',
    finished: 'História concluída!',
    finishInvite: 'Você leu todas as partes. Que tal concluir a história?',
    decks: 'Decks da história',
    browse: 'Folhear',
    browseDeck: (name: string) => `Folhear ${name}`,
    parts: 'Partes',
    part: (position: number) => `Parte ${position}`,
    current: 'Você está aqui',
    read: 'Lida',
    markAsRead: 'Marcar como lida',
    partRead: (position: number) => `Parte ${position}: Lida`,
    markPartAsRead: (position: number) => `Parte ${position}: Marcar como lida`,
    showTranslation: 'Mostrar tradução',
    hideTranslation: 'Esconder tradução',
    showAllTranslations: 'Mostrar todas as traduções',
    hideAllTranslations: 'Esconder todas as traduções',
    showTranslationOf: (position: number) => `Mostrar tradução da parte ${position}`,
    hideTranslationOf: (position: number) => `Esconder tradução da parte ${position}`,
    translationOf: (position: number) => `Tradução da parte ${position}`,
  },

  editor: {
    title: 'Título',
    parts: 'Partes',
    modes: { write: 'Escrever', preview: 'Prévia' },
    moveUp: (position: number) => `Subir parte ${position}`,
    moveDown: (position: number) => `Descer parte ${position}`,
    deletePart: (position: number) => `Excluir parte ${position}`,
    partText: (position: number) => `Texto da parte ${position}`,
    moved: (position: number) => `Agora é a parte ${position}`,
    noText: 'Sem texto',
    addPart: 'Adicionar parte',
    markdownHint: 'Os textos aceitam Markdown. Ctrl + Enter salva.',
    create: 'Criar história',
    deletePartTitle: (position: number) => `Excluir a parte ${position}?`,
    deletePartDescription: 'O texto dela sai do editor. A história só muda quando você salvar.',
    /** RN-32: o que acontece com os grifos de uma parte excluída. */
    lostNotes: (notes: number) =>
      plural(notes, {
        one: '1 nota dela vira um post-it da história, com o trecho citado.',
        other: `${number(notes)} notas dela viram post-its da história, com o trecho citado.`,
      }),
    lostHighlights: (highlights: number) =>
      plural(highlights, {
        one: '1 grifo sem nota fica sem lugar.',
        other: `${number(highlights)} grifos sem nota ficam sem lugar.`,
      }),
    split: 'Dividir um texto',
    splitText: 'Texto inteiro',
    splitHint: 'Cada linha em branco começa uma parte nova.',
    splitResult: (total: number) => `Vai virar ${parts(total)}.`,
    splitConfirm: 'Adicionar ao fim',
    translation: (position: number) => `Tradução da parte ${position} (opcional)`,
    addTranslation: (position: number) => `Adicionar tradução à parte ${position} (opcional)`,
    editTranslation: (position: number) => `Editar tradução da parte ${position}`,
    addTranslationShort: 'Tradução (opcional)',
    editTranslationShort: 'Editar tradução',
    /** RN-67: ao excluir uma parte. */
    lostTranslation: 'A tradução dela também sai.',
    pasteTranslation: 'Colar a tradução',
    wholeTranslation: 'Tradução inteira',
    pasteHint: 'Cada linha em branco começa a tradução da parte seguinte.',
    pastePreview: 'Prévia',
    noPart: 'Sem parte',
    noMatch: 'Sem tradução aqui',
    pasteResult: (translations: number, total: number) => `${number(translations)} de ${parts(total)} com tradução neste texto.`,
    pasteTooMany: (translations: number, total: number) => 
      `Há ${number(translations)} traduções para ${parts(total)}. Junte ou tire trechos até sobrar no máximo uma para cada parte.`,
    pasteReplaces: (translations: number) =>
      plural(translations, {
        one: '1 tradução que já existe será trocada.',
        other: `${number(translations)} traduções que já existem serão trocadas.`,
      }),
    pasteConfirm: 'Aplicar às partes',
  },

  notes: {
    title: 'Notas',
    highlights: 'Grifos',
    noHighlights: 'Selecione um trecho do texto para grifar.',
    removeHighlight: 'Remover grifo',
    removeHighlightOf: (quote: string) => `Remover o grifo “${quote}”`,
    removeTitle: 'Remover este grifo?',
    removeDescription: `O grifo e a nota dele vão ${trash}. O texto da história não muda.`,
    removed: 'Grifo removido.',
    highlighted: 'Trecho grifado.',
    highlightOf: (quote: string) => `Grifo: ${quote}`,
    newHighlight: 'Novo grifo',
    note: 'Nota',
    noNote: 'Este grifo não tem nota.',
    editNote: 'Editar nota',
    addNote: 'Adicionar nota',
    yourNote: 'Sua nota, em Markdown',
    selection: 'Texto selecionado',
    highlight: 'Grifar',
    annotate: 'Grifar e anotar',
    inPart: (position: number) => `Parte ${position}`,
    inPartWithNote: (position: number) => `Parte ${position} · Com nota`,
    lost: 'Sem lugar',
    lostWithNote: 'Trecho não encontrado · Com nota',
    loadError: 'Não foi possível ler os grifos. Feche o app e abra de novo.',
    stickies: 'Post-its',
    noStickies: 'Anote algo sobre a história inteira.',
    newSticky: 'Novo post-it',
    yourSticky: 'Seu post-it, em Markdown',
    editSticky: 'Editar post-it',
    deleteSticky: 'Excluir post-it',
    deleteStickyTitle: 'Excluir este post-it?',
    stickySaved: 'Post-it salvo.',
    stickyCreated: 'Post-it criado.',
    stickyDeleted: 'Post-it excluído.',
    stickiesLoadError: 'Não foi possível ler os post-its. Feche o app e abra de novo.',
    refusals: {
      'empty-selection': 'Selecione um trecho do texto.',
      'empty-note': 'Escreva algo no post-it.',
      overlap: 'Este trecho já tem um grifo. Clique nele para abrir a nota.',
      'marker-in-text': 'O texto tem uma linha que o app usa para separar partes. Tire essa linha.',
    },
  },

  listening: {
    title: 'MAR',
    week: 'Esta semana',
    month: 'Este mês',
    period: (start: string, end: string) => `${format.day(start)} a ${format.day(end)}`,
    open: 'Ver sessões',
    byDay: 'MAR por dia',
    ofListening: 'de MAR',
    /** 95 vira `1 h 35 min`. */
    duration: (total: number) => {
      const [hours, minutes] = [Math.floor(total / 60), total % 60]
      if (hours === 0) return `${minutes} min`
      return minutes === 0 ? `${number(hours)} h` : `${number(hours)} h ${minutes} min`
    },
    register: 'Registrar sessão de MAR',
    edit: 'Editar sessão de MAR',
    sessions: 'Sessões',
    sessionList: 'Sessões de MAR',
    count: (sessions: number) => count(sessions, { one: 'sessão', other: 'sessões' }),
    empty: 'Nenhuma sessão registrada ainda.',
    emptyDescription: 'Ouviu algo no idioma? Registre a primeira.',
    editAt: (position: number) => `Editar sessão ${position}`,
    deleteAt: (position: number) => `Excluir sessão ${position}`,
    deleteTitle: 'Excluir esta sessão?',
    deleteDescription: `Ela sai do resumo e vai ${trash}.`,
    comprehensionOf: (level: number) => `Compreensão ${level} de 5`,
    fields: {
      title: 'Título',
      link: 'Link',
      minutes: 'Duração (minutos)',
      date: 'Data',
      comprehension: 'Compreensão, de 1 (quase nada) a 5 (quase tudo)',
      notes: 'O que ficou na cabeça (opcional)',
    },
    confirm: 'Registrar',
    loadError: 'Não foi possível ler as sessões de MAR. Feche o app e abra de novo.',
    refusals: {
      'empty-session': 'Escreva um título ou um link.',
      'invalid-link': 'O link precisa ser um endereço completo, começando com http:// ou https://.',
      'invalid-date': 'Escolha uma data válida.',
      'future-date': 'A data não pode ser no futuro.',
      'invalid-minutes': 'Escreva a duração em minutos, com um número inteiro a partir de 1.',
      'invalid-comprehension': 'Escolha a compreensão, de 1 a 5.',
      'marker-in-text': 'O texto não pode ser gravado como está. Mude-o e tente de novo.',
    },
  },
}

/** Um idioma novo precisa de todas estas chaves, e de nenhuma outra, para o app compilar. */
export type Texts = typeof ptBR
