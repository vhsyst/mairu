import { createFormat } from './format'
import type { Texts } from './pt-BR'

const format = createFormat('es', { day: '2-digit', month: '2-digit', year: 'numeric' })
const { number, plural, count } = format

const cards = (cards: number) => count(cards, { one: 'tarjeta', other: 'tarjetas' })
const parts = (parts: number) => count(parts, { one: 'parte', other: 'partes' })
const trash = 'a la papelera del sistema'
const aside = (detail: string | null) => (detail ? ` (${detail})` : '')
const suffix = (owner?: string) => (owner ? ` ${owner}` : '')

// Ainda sem a leitura de alguém que fale espanhol.
export const es: Texts = {
  format,
  weekDays: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],

  common: {
    cancel: 'Cancelar',
    close: 'Cerrar',
    create: 'Crear',
    save: 'Guardar',
    delete: 'Eliminar',
    name: 'Nombre',
    movedToTrash: `Irá ${trash}.`,
    position: (position, total) => `${number(position)} de ${number(total)}`,
    markdownHint: 'Admite Markdown. Ctrl + Enter guarda.',
    showMore: (rest) => `Mostrar más (${rest})`,
    linkFailed: '(no se pudo abrir el enlace)',
    appDataError: 'No se pudieron leer los datos de la aplicación. Ciérrala y vuelve a abrirla.',
  },

  filters: {
    found: (found, total) => `${number(found)} de ${total}`,
    nothingWith: (search) => `No se encontró nada con “${search}”.`,
    nothing: 'No se encontró nada con estos filtros.',
    clear: 'Borrar filtros',
  },

  search: {
    title: 'Buscar en el vault',
    field: 'Palabra o frase',
    results: 'Resultados',
    hint: 'Busca en historias, tarjetas, mazos y notas.',
    nothing: (search) => `No se encontró nada con “${search}”.`,
    error: 'No se pudo buscar. Cierra la aplicación y vuelve a abrirla.',
    note: 'Nota',
    groups: { open: 'En esta historia', story: 'Historias', card: 'Tarjetas', deck: 'Mazos', note: 'Notas' },
  },

  files: {
    saveBlocked: (path) => `No se guardó nada: el archivo ${path} tiene un problema. Corrígelo e inténtalo de nuevo.`,
    saveChanged:
      'El archivo cambió fuera de la aplicación y no se guardó nada. Copia tu texto, cancela y vuelve a abrirlo.',
    deleteBlocked: (path) =>
      `No se eliminó nada: el archivo ${path} tiene un problema. Corrígelo e inténtalo de nuevo.`,
    deleteChanged: 'Algo cambió fuera de la aplicación y no se eliminó nada. Revísalo e inténtalo de nuevo.',
    saveError: 'No se pudo guardar. Comprueba que haya espacio en el disco y que puedas escribir en la carpeta del vault.',
    deleteError: 'No se pudo mover a la papelera. No se eliminó nada.',
    moveBlocked: (path) =>
      `La tarjeta no se movió: el archivo ${path} tiene un problema. Corrígelo e inténtalo de nuevo.`,
    moveChanged: 'Algo cambió fuera de la aplicación y la tarjeta no se movió. Revísalo e inténtalo de nuevo.',
    moveError: 'No se pudo mover la tarjeta. Comprueba que puedas escribir en la carpeta del vault.',
  },

  unsaved: {
    title: '¿Salir sin guardar?',
    closeTitle: '¿Cerrar sin guardar?',
    description: 'Se perderán los cambios de esta pantalla.',
    closeDescription: 'Se perderán los cambios de la pantalla abierta.',
    stay: 'Seguir editando',
    leave: 'Salir sin guardar',
    close: 'Cerrar sin guardar',
  },

  navigation: {
    label: 'Principal',
    home: 'Inicio',
    review: 'Repasar',
    stories: 'Historias',
    decks: 'Mazos',
    listening: 'MAR',
    settings: 'Ajustes',
  },

  shortcuts: {
    title: 'Atajos de teclado',
    general: 'General',
    browsing: 'Al hojear un mazo',
    story: 'En la historia',
    actions: {
      search: 'Buscar en el vault',
      replay: 'Repetir el audio',
      edit: 'Editar la tarjeta o la historia',
      help: 'Mostrar esta lista',
      rate: 'Responder',
      browse: 'Tarjeta anterior y siguiente',
      fontSize: 'Reducir y aumentar la letra',
      resetFont: 'Restablecer el tamaño de la letra',
    },
  },

  audio: {
    group: (owner) => `Audio${suffix(owner)}`,
    current: (name) => `Audio: ${name}`,
    dropHint: 'Arrastra el audio aquí o',
    clickHint: 'haz clic para elegir',
    formats: 'Opcional: MP3, M4A, OGG, OPUS, WAV o FLAC',
    choose: (owner) => `Elegir audio${suffix(owner)}`,
    replace: (owner) => `Cambiar audio${suffix(owner)}`,
    remove: (owner) => `Quitar audio${suffix(owner)}`,
    chooseError: 'No se pudo elegir el audio.',
    dropToAttach: 'Suelta para adjuntar',
    dropToReplace: 'Suelta para cambiar',
    dropRefusals: {
      'many-files': 'Suelta un archivo a la vez.',
      folder: 'Suelta un archivo de audio, no una carpeta.',
      missing: 'No se encontró el archivo. Inténtalo de nuevo o usa el botón de elegir.',
      unsupported: 'Este tipo de archivo no se admite. Usa MP3, M4A, OGG, OPUS, WAV o FLAC.',
    },
    play: (label) => `Reproducir ${label}`,
    pause: (label) => `Pausar ${label}`,
    seek: (label) => `Posición del ${label}`,
    speed: (label) => `Velocidad del ${label}`,
    time: (time, duration) => `${time} de ${duration}`,
    playError: 'Audio no encontrado o no válido.',
    dialogTitle: 'Elige el audio',
    dialogButton: 'Usar este audio',
    fileType: 'Audio',
    ofCard: 'audio de la tarjeta',
    ofCardAt: (position) => `audio de la tarjeta ${position}`,
    ofPart: (position) => `audio de la parte ${position}`,
    ofStory: 'audio de la historia',
    storyOwner: 'de la historia',
    partOwner: (position) => `de la parte ${position}`,
  },

  dashboard: {
    title: '¡Buen estudio!',
    decksDescription: 'Crea y edita tus mazos y tarjetas.',
    openDecks: 'Ver mazos',
  },

  vaults: {
    welcome: '¿Empezamos?',
    welcomeDescription: 'Cada idioma vive en un vault, una carpeta de tu ordenador.',
    create: 'Crear vault',
    openFolder: 'Abrir carpeta',
    recent: 'Recientes',
    removeRecent: (name) => `Quitar ${name} de la lista`,
    removeRecentHint: 'Quitar de la lista. La carpeta no se borra.',
    newTitle: 'Nuevo vault',
    namePlaceholder: 'Ej.: Inglés',
    chooseFolder: 'Elegir carpeta',
    folderHint: 'Los archivos quedan directamente en la carpeta elegida, que debe estar vacía.',
    folderRequired: 'Elige la carpeta del vault.',
    createError: 'No se pudo crear el vault en esta carpeta. Comprueba que puedas escribir en ella.',
    refusals: {
      'empty-name': 'Escribe un nombre para el vault.',
      'folder-missing': 'La carpeta elegida ya no existe. Elige otra.',
      'folder-occupied': 'La carpeta ya tiene otros archivos. Elige una carpeta vacía.',
      'already-a-vault': 'Esta carpeta ya es un vault. Usa “Abrir carpeta” para abrirla.',
    },
    newFolderDialogTitle: 'Elige la carpeta del nuevo vault',
    newFolderDialogButton: 'Usar esta carpeta',
    openDialogTitle: 'Abrir vault',
    current: (name) => `Vault: ${name}`,
    opened: 'Vault actual',
    switch: 'Cambiar de vault',
    switchTo: 'Cambiar a',
    opening: (name) => `Abriendo “${name}”`,
    checking: 'Comprobando los archivos…',
    phases: {
      copying: 'Copiando los archivos',
      reading: 'Leyendo los archivos',
      scheduling: 'Calculando los repasos',
    },
    progress: (phase, done, total) => `${phase}: ${number(done)} de ${number(total)}`,
    openFailed: (name) => `No se pudo abrir “${name}”`,
    tryAgain: 'Intentar de nuevo',
    dismissProblem: 'Cerrar aviso',
    problems: {
      'folder-missing': () =>
        'No se encontró la carpeta. Si está en una memoria USB o en otro disco, conéctalo e inténtalo de nuevo.',
      'backup-copy': () =>
        'Esta carpeta es una copia de seguridad, y abrirla aquí la cambiaría. Cópiala en otro lugar, como Documentos, y abre la nueva.',
      'not-a-vault': () => 'Esta carpeta no es un vault: falta el archivo mairu.json.',
      'git-conflict': () => 'El archivo mairu.json tiene un conflicto de git. Resuelve el conflicto e inténtalo de nuevo.',
      'newer-format': () =>
        'Este vault fue creado por una versión más nueva de Mairú. Actualiza la aplicación para abrirlo.',
      'invalid-settings': (detail) =>
        `El archivo mairu.json tiene un error${detail ? ` en el campo ${detail}` : ''}. Corrígelo e inténtalo de nuevo.`,
      unreadable: (detail) => `No se pudo leer el archivo mairu.json${aside(detail)}.`,
      unexpected: (detail) => `Algo salió mal${detail ? `: ${detail}` : '.'}`,
    },
  },

  settings: {
    title: 'Ajustes',
    appearance: 'Apariencia',
    appearanceDescription: 'La elección vale para todos los vaults y se mantiene al volver a abrir la aplicación.',
    theme: 'Tema',
    themes: { light: 'Claro', dark: 'Oscuro', system: 'Igual que el sistema' },
    toLight: 'Cambiar al tema claro',
    toDark: 'Cambiar al tema oscuro',
    themeNotSaved: 'El tema cambió, pero la elección no se guardó. Comprueba el espacio en disco y elige de nuevo.',
    language: 'Idioma',
    languageDescription:
      'Solo cambia los textos de la aplicación. Tus historias, notas y tarjetas siguen como están. El campo de fecha de MAR cambia al volver a abrir la aplicación.',
    systemLanguage: 'Igual que el sistema',
    languageNotSaved: 'El idioma cambió, pero la elección no se guardó. Comprueba el espacio en disco y elige de nuevo.',
  },

  backups: {
    title: 'Copias de seguridad',
    description:
      'Una vez al día, la aplicación copia los textos y el historial de este vault en otra carpeta de este ordenador y guarda las 7 copias más recientes. Los audios no se incluyen.',
    last: 'Última copia',
    first: 'Haciendo la primera…',
    none: 'Ninguna todavía',
    openFolder: 'Abrir carpeta de copias',
    openFolderError: 'No se pudo abrir la carpeta de copias. Inténtalo de nuevo.',
    failed: (reason) =>
      `No se hizo la copia de seguridad. El vault y las copias anteriores siguen como estaban, y la aplicación lo intentará de nuevo la próxima vez que abra este vault. Motivo: ${reason}`,
    restoreTitle: 'Cómo restaurar',
    restoreSteps: [
      'Copia la carpeta de la fecha que quieras en otro lugar, como Documentos.',
      'Si aún tienes el vault antiguo, copia su carpeta “audio” dentro de la nueva.',
      'En el menú del vault, usa “Abrir carpeta” y elige la carpeta nueva.',
    ],
  },

  problems: {
    title: 'Archivos con problemas',
    description:
      'La aplicación deja fuera lo que no puede leer y nunca corrige un archivo por su cuenta. Después de corregirlo, vuelve a esta ventana y saldrá de la lista.',
    none: 'No se encontró ningún problema.',
    count: (files) => count(files, { one: 'archivo con problemas', other: 'archivos con problemas' }),
    showAll: 'Mostrar todos',
    noticeDescription: 'El resto del vault funciona con normalidad.',
    open: 'Ver problemas',
    atLine: (path, line) => `${path}, línea ${line}`,
    sameId: 'El mismo id en:',
    openLocation: 'Abrir ubicación',
    openLocationOf: (path) => `Abrir ubicación de ${path}`,
    loadError: 'No se pudieron comprobar los problemas del vault. Cierra la aplicación y vuelve a abrirla.',
    locationError: 'No se pudo abrir la ubicación. Puede que el archivo se haya movido o eliminado.',
    index: 'Índice',
    indexDescription:
      'Si una lista o un vencimiento parece incorrecto, la aplicación puede leer de nuevo todo el vault. Ninguno de sus archivos cambia.',
    rebuild: 'Rehacer el índice',
    rebuilding: 'Rehaciendo el índice…',
    rebuilt: 'Índice rehecho.',
    rebuildError:
      'No se pudo rehacer el índice. Los archivos del vault no cambiaron. Comprueba el espacio en disco e inténtalo de nuevo.',
    reasons: {
      'git-conflict': () =>
        'Git no pudo unir dos cambios de este archivo. Ábrelo, elige lo que se queda y borra las líneas que empiezan por <<<<<<<, ======= y >>>>>>>.',
      'duplicate-id': (detail) =>
        `Dos partes de esta historia tienen el mismo id${aside(detail)}. Cambia el id de una de ellas.`,
      'invalid-encoding': () =>
        'El archivo no está en UTF-8. Ábrelo en un editor de texto y guárdalo con esa codificación.',
      'invalid-frontmatter': () =>
        'El encabezado del archivo, entre las líneas ---, está incompleto o tiene un error. Corrígelo en un editor de texto.',
      'invalid-json': () => 'El contenido no está en formato JSON. Corrígelo en un editor de texto.',
      'invalid-field': (detail) =>
        `El campo ${detail ? `“${detail}” ` : ''}falta o tiene un valor que la aplicación no entiende. Corrígelo en un editor de texto.`,
      'invalid-marker': (detail) =>
        `El marcador de una parte de la historia tiene un error${detail ? `: ${detail}` : ''}. Corrígelo en un editor de texto.`,
      'ambiguous-text': () =>
        'La aplicación no puede leer este contenido sin riesgo de cambiarlo. Revísalo en un editor de texto.',
      'newer-format': () =>
        'El archivo fue creado por una versión más nueva de Mairú. Actualiza la aplicación para usarlo.',
      missing: () =>
        'El archivo desapareció mientras la aplicación lo leía. Vuelve a esta ventana para comprobarlo de nuevo.',
      unreadable: (detail) =>
        `No se pudo leer el archivo o la carpeta${aside(detail)}. Comprueba que tengas permiso y que ningún otro programa lo esté usando.`,
    },
    duplicateInOtherFile:
      'Otro archivo tiene el mismo id, y la aplicación no sabe cuál usar. Quédate con uno y saca los demás de la carpeta del vault.',
  },

  review: {
    label: 'Repaso',
    decks: { today: 'Mazo del día', again: 'Repasar otra vez hoy' },
    dueToday: (cards) => `${plural(cards, { one: 'tarjeta', other: 'tarjetas' })} para repasar hoy`,
    start: 'Repasar ahora',
    nothing: 'Nada que repasar ahora.',
    skipped: (cards) => plural(cards, { one: 'tarjeta saltada', other: 'tarjetas saltadas' }),
    startSkipped: 'Repasar',
    close: 'Cerrar repaso',
    undo: 'Deshacer la última respuesta',
    progress: 'Progreso de la sesión',
    front: 'Anverso',
    back: 'Reverso',
    audioOnly: 'Solo audio',
    noBack: 'Sin reverso',
    showBack: 'Mostrar reverso',
    spaceKey: 'espacio',
    answers: 'Respuestas',
    ratings: {
      1: { name: 'Saltar', meaning: 'No me acordé' },
      2: { name: 'Difícil', meaning: 'Me costó mucho' },
      3: { name: 'Moderado', meaning: 'Me costó un poco' },
      4: { name: 'Fácil', meaning: 'Me acordé al instante' },
    },
    hardHint: 'Difícil también es haberse acordado. Si lo olvidaste, usa Saltar.',
    loadError: 'No se pudieron leer las tarjetas del repaso. Cierra la aplicación y vuelve a abrirla.',
    answerChanged: 'La tarjeta cambió o ya se respondió en otro lugar, y esta respuesta no se guardó.',
    finished: 'Repaso terminado',
    emptyDeck: 'No quedan tarjetas en este mazo',
    allDone: 'Terminaste el repaso de hoy.',
    todayDone: 'Respondiste todas las tarjetas de hoy.',
    todayPending: 'Todavía hay tarjetas en el mazo del día.',
    reviewedCards: (cards) => plural(cards, { one: 'tarjeta repasada', other: 'tarjetas repasadas' }),
    pendingAgain: 'para repasar otra vez hoy',
    pendingToday: 'en el mazo del día',
    reviewSkipped: (cards) =>
      plural(cards, { one: 'Repasar la saltada', other: `Repasar las ${number(cards)} saltadas` }),
    backHome: 'Volver al inicio',
  },

  decks: {
    title: 'Mazos',
    count: (decks) => count(decks, { one: 'mazo', other: 'mazos' }),
    search: 'Buscar mazo',
    storyFilter: 'Historia vinculada',
    anyStory: 'Todos los mazos',
    new: 'Nuevo mazo',
    edit: 'Editar mazo',
    delete: 'Eliminar mazo',
    more: 'Más acciones del mazo',
    empty: 'Ningún mazo todavía',
    emptyDescription: 'Crea el primero para guardar tus tarjetas.',
    back: 'Volver a los mazos',
    missing: 'Este mazo ya no existe en este vault.',
    stories: 'Historias del mazo',
    description: 'Descripción (opcional)',
    linkedStories: 'Historias vinculadas (opcional)',
    loadError: 'No se pudieron leer los mazos. Cierra la aplicación y vuelve a abrirla.',
    deleteTitle: (name) => `¿Eliminar “${name}”?`,
    deleteDescription: (total) => {
      if (total === 0) return `El mazo está vacío e irá ${trash}.`
      return `El mazo y ${cards(total)} irán ${trash}.`
    },
    refusals: {
      'empty-name': 'Escribe un nombre para el mazo.',
      'empty-card': 'Escribe el anverso de la tarjeta o elige un audio.',
      'marker-in-text':
        'El anverso tiene una línea con solo <!-- back -->, que la aplicación usa para separar el reverso. Quita esa línea.',
      'audio-missing': 'El audio elegido ya no existe. Elige otro.',
      'audio-unsupported': 'Este tipo de audio no se admite. Usa MP3, M4A, OGG, OPUS, WAV o FLAC.',
    },
  },

  cards: {
    list: 'Tarjetas',
    count: cards,
    search: 'Buscar tarjeta',
    new: 'Nueva tarjeta',
    edit: 'Editar tarjeta',
    create: 'Crear tarjeta',
    created: (total) => count(total, { one: 'tarjeta creada', other: 'tarjetas creadas' }),
    editAt: (position) => `Editar tarjeta ${position}`,
    moreAt: (position) => `Más acciones de la tarjeta ${position}`,
    move: 'Mover a…',
    delete: 'Eliminar tarjeta',
    moveTitle: '¿A qué mazo quieres moverla?',
    noOtherDeck: 'No hay otro mazo en este vault. Crea uno en “Mazos” para mover esta tarjeta.',
    noDeckFound: (search) => `Ningún mazo con “${search}”.`,
    moved: (deck) => `Movida a “${deck}”`,
    undoMove: 'Deshacer',
    deleteTitle: '¿Eliminar esta tarjeta?',
    empty: 'Este mazo todavía no tiene tarjetas',
    emptyDescription: 'Crea la primera en “Nueva tarjeta”.',
  },

  browse: {
    back: 'Volver a la historia',
    empty: 'Este mazo no tiene tarjetas.',
    previous: 'Anterior',
    next: 'Siguiente',
  },

  stories: {
    title: 'Historias',
    count: (stories) => count(stories, { one: 'historia', other: 'historias' }),
    parts,
    search: 'Buscar historia',
    statusFilter: 'Estado',
    statusOptions: { all: 'Todas', new: 'Sin empezar', reading: 'En curso', finished: 'Terminadas' },
    new: 'Nueva historia',
    edit: 'Editar historia',
    delete: 'Eliminar historia',
    more: 'Más acciones de la historia',
    empty: 'Ninguna historia todavía',
    emptyDescription: 'Escribe o pega la primera. No necesita un mazo.',
    createFirst: 'Crear la primera historia',
    others: 'Otras historias',
    openAll: 'Ver todas',
    back: 'Volver a las historias',
    missing: 'Esta historia ya no existe en este vault.',
    loadError: 'No se pudieron leer las historias. Cierra la aplicación y vuelve a abrirla.',
    statuses: { new: 'Sin empezar', reading: 'En curso', finished: 'Terminada' },
    actions: { new: 'Leer', reading: 'Continuar', finished: 'Abrir historia' },
    progress: (read, total) =>
      `${number(read)} de ${parts(total)} ${plural(read, { one: 'leída', other: 'leídas' })}`,
    rereadInvite: '¿Y si la lees de nuevo?',
    allRead: 'Leíste todas las partes.',
    stoppedAt: (position, total) => `Te quedaste en la parte ${number(position)} de ${number(total)}.`,
    unread: (unread) =>
      `${plural(unread, { one: 'Falta', other: 'Faltan' })} ${parts(unread)} por leer. Si terminas ahora, podrás reabrir la historia después.`,
    studyChanged: 'La historia cambió o ya se marcó en otro lugar, y no se guardó nada. Revísala e inténtalo de nuevo.',
    deleteTitle: (title) => `¿Eliminar “${title}”?`,
    deleteDescription: (notes) => {
      const kept = 'Los mazos vinculados a ella se conservan.'
      if (notes === 0) return `La historia y sus partes irán ${trash}. ${kept}`
      return `La historia, sus partes y ${count(notes, { one: 'nota', other: 'notas' })} irán ${trash}. ${kept}`
    },
    refusals: {
      'empty-title': 'Escribe un título para la historia.',
      'no-parts': 'La historia necesita al menos una parte.',
      'empty-part': 'Cada parte necesita texto o audio. Rellena o elimina la que está vacía.',
      'marker-in-text':
        'Un texto tiene una línea que empieza por <!-- part:, que la aplicación usa para separar las partes. Quita esa línea.',
      'audio-missing': 'Uno de los audios elegidos ya no existe. Elige otro.',
      'audio-unsupported': 'Uno de los audios es de un tipo no admitido. Usa MP3, M4A, OGG, OPUS, WAV o FLAC.',
    },
  },

  reading: {
    smallerFont: 'Reducir la letra',
    largerFont: 'Aumentar la letra',
    fontNotSaved: 'No se pudo guardar el tamaño de la letra.',
    showNotes: 'Mostrar las notas',
    hideNotes: 'Ocultar las notas',
    showNotesWithDraft: 'Mostrar las notas: hay un texto sin guardar',
    notesNotSaved: 'No se pudo guardar la elección de mostrar las notas.',
    progress: 'Progreso',
    start: 'Empezar',
    reopen: 'Reabrir',
    reread: 'Releer',
    finish: 'Terminar',
    finishTitle: '¿Terminar sin leerlo todo?',
    end: 'Fin de la historia',
    finished: '¡Historia terminada!',
    finishInvite: 'Leíste todas las partes. ¿Y si terminas la historia?',
    decks: 'Mazos de la historia',
    browse: 'Hojear',
    browseDeck: (name) => `Hojear ${name}`,
    parts: 'Partes',
    part: (position) => `Parte ${position}`,
    current: 'Estás aquí',
    read: 'Leída',
    markAsRead: 'Marcar como leída',
    partRead: (position) => `Parte ${position}: Leída`,
    markPartAsRead: (position) => `Parte ${position}: Marcar como leída`,
  },

  editor: {
    title: 'Título',
    parts: 'Partes',
    modes: { write: 'Escribir', preview: 'Vista previa' },
    moveUp: (position) => `Subir parte ${position}`,
    moveDown: (position) => `Bajar parte ${position}`,
    deletePart: (position) => `Eliminar parte ${position}`,
    partText: (position) => `Texto de la parte ${position}`,
    moved: (position) => `Ahora es la parte ${position}`,
    noText: 'Sin texto',
    addPart: 'Añadir parte',
    markdownHint: 'Los textos admiten Markdown. Ctrl + Enter guarda.',
    create: 'Crear historia',
    deletePartTitle: (position) => `¿Eliminar la parte ${position}?`,
    deletePartDescription: 'Su texto sale del editor. La historia solo cambia cuando guardas.',
    lostNotes: (notes) =>
      plural(notes, {
        one: '1 de sus notas pasa a ser una nota adhesiva de la historia, con el fragmento citado.',
        other: `${number(notes)} de sus notas pasan a ser notas adhesivas de la historia, con el fragmento citado.`,
      }),
    lostHighlights: (highlights) =>
      plural(highlights, {
        one: '1 subrayado sin nota se queda sin lugar.',
        other: `${number(highlights)} subrayados sin nota se quedan sin lugar.`,
      }),
    split: 'Dividir un texto',
    splitText: 'Texto completo',
    splitHint: 'Cada línea en blanco empieza una parte nueva.',
    splitResult: (total) => `Se convertirá en ${parts(total)}.`,
    splitConfirm: 'Añadir al final',
  },

  notes: {
    title: 'Notas',
    highlights: 'Subrayados',
    noHighlights: 'Selecciona un fragmento del texto para subrayarlo.',
    removeHighlight: 'Quitar subrayado',
    removeHighlightOf: (quote) => `Quitar el subrayado “${quote}”`,
    removeTitle: '¿Quitar este subrayado?',
    removeDescription: `El subrayado y su nota irán ${trash}. El texto de la historia no cambia.`,
    removed: 'Subrayado quitado.',
    highlighted: 'Fragmento subrayado.',
    highlightOf: (quote) => `Subrayado: ${quote}`,
    newHighlight: 'Nuevo subrayado',
    note: 'Nota',
    noNote: 'Este subrayado no tiene nota.',
    editNote: 'Editar nota',
    addNote: 'Añadir nota',
    yourNote: 'Tu nota, en Markdown',
    selection: 'Texto seleccionado',
    highlight: 'Subrayar',
    annotate: 'Subrayar y anotar',
    inPart: (position) => `Parte ${position}`,
    inPartWithNote: (position) => `Parte ${position} · Con nota`,
    lost: 'Sin lugar',
    lostWithNote: 'Fragmento no encontrado · Con nota',
    loadError: 'No se pudieron leer los subrayados. Cierra la aplicación y vuelve a abrirla.',
    stickies: 'Notas adhesivas',
    noStickies: 'Anota algo sobre toda la historia.',
    newSticky: 'Nueva nota adhesiva',
    yourSticky: 'Tu nota adhesiva, en Markdown',
    editSticky: 'Editar nota adhesiva',
    deleteSticky: 'Eliminar nota adhesiva',
    deleteStickyTitle: '¿Eliminar esta nota adhesiva?',
    stickySaved: 'Nota adhesiva guardada.',
    stickyCreated: 'Nota adhesiva creada.',
    stickyDeleted: 'Nota adhesiva eliminada.',
    stickiesLoadError: 'No se pudieron leer las notas adhesivas. Cierra la aplicación y vuelve a abrirla.',
    refusals: {
      'empty-selection': 'Selecciona un fragmento del texto.',
      'empty-note': 'Escribe algo en la nota adhesiva.',
      overlap: 'Este fragmento ya está subrayado. Haz clic en él para abrir la nota.',
      'marker-in-text': 'El texto tiene una línea que la aplicación usa para separar partes. Quita esa línea.',
    },
  },

  listening: {
    title: 'MAR',
    week: 'Esta semana',
    month: 'Este mes',
    period: (start, end) => `${format.day(start)} a ${format.day(end)}`,
    open: 'Ver sesiones',
    byDay: 'MAR por día',
    ofListening: 'de MAR',
    duration: (total) => {
      const [hours, minutes] = [Math.floor(total / 60), total % 60]
      if (hours === 0) return `${minutes} min`
      return minutes === 0 ? `${number(hours)} h` : `${number(hours)} h ${minutes} min`
    },
    register: 'Registrar sesión de MAR',
    edit: 'Editar sesión de MAR',
    sessions: 'Sesiones',
    sessionList: 'Sesiones de MAR',
    count: (sessions) => count(sessions, { one: 'sesión', other: 'sesiones' }),
    empty: 'Ninguna sesión registrada todavía.',
    emptyDescription: '¿Escuchaste algo en el idioma? Registra la primera.',
    editAt: (position) => `Editar sesión ${position}`,
    deleteAt: (position) => `Eliminar sesión ${position}`,
    deleteTitle: '¿Eliminar esta sesión?',
    deleteDescription: `Saldrá del resumen e irá ${trash}.`,
    comprehensionOf: (level) => `Comprensión ${level} de 5`,
    fields: {
      title: 'Título',
      link: 'Enlace',
      minutes: 'Duración (minutos)',
      date: 'Fecha',
      comprehension: 'Comprensión, de 1 (casi nada) a 5 (casi todo)',
      notes: 'Lo que se te quedó (opcional)',
    },
    confirm: 'Registrar',
    loadError: 'No se pudieron leer las sesiones de MAR. Cierra la aplicación y vuelve a abrirla.',
    refusals: {
      'empty-session': 'Escribe un título o un enlace.',
      'invalid-link': 'El enlace debe ser una dirección completa, que empiece por http:// o https://.',
      'invalid-date': 'Elige una fecha válida.',
      'future-date': 'La fecha no puede ser futura.',
      'invalid-minutes': 'Escribe la duración en minutos, con un número entero a partir de 1.',
      'invalid-comprehension': 'Elige la comprensión, de 1 a 5.',
      'marker-in-text': 'El texto no se puede guardar como está. Cámbialo e inténtalo de nuevo.',
    },
  },
}
