import { createFormat } from './format'
import type { Texts } from './pt-BR'

const format = createFormat('ja', { day: 'numeric', month: 'long', year: 'numeric' })
const { number } = format

// O japonês não tem plural nem espaço: o contador vem colado ao número.
const cards = (cards: number) => `${number(cards)}枚のカード`
const parts = (parts: number) => `${number(parts)}パート`
const aside = (detail: string | null) => (detail ? `（${detail}）` : '')

// Ainda sem a leitura de alguém que fale japonês.
export const ja: Texts = {
  format,
  weekDays: ['月', '火', '水', '木', '金', '土', '日'],

  common: {
    cancel: 'キャンセル',
    close: '閉じる',
    create: '作成',
    save: '保存',
    delete: '削除',
    name: '名前',
    movedToTrash: 'システムのゴミ箱に移動します。',
    position: (position, total) => `${number(position)} / ${number(total)}`,
    markdownHint: 'Markdownが使えます。Ctrl + Enterで保存します。',
    showMore: (rest) => `もっと表示（残り${rest}）`,
    linkFailed: '（リンクを開けませんでした）',
    appDataError: 'アプリのデータを読み込めませんでした。アプリを閉じて、もう一度開いてください。',
  },

  filters: {
    found: (found, total) => `${total}中${number(found)}件`,
    nothingWith: (search) => `「${search}」に一致するものはありません。`,
    nothing: 'この条件に一致するものはありません。',
    clear: '絞り込みを解除',
  },

  files: {
    saveBlocked: (path) =>
      `保存されませんでした。ファイル ${path} に問題があります。修正してから、もう一度お試しください。`,
    saveChanged:
      'ファイルがアプリの外で変更されたため、保存されませんでした。入力した文章をコピーし、キャンセルしてから開き直してください。',
    deleteBlocked: (path) =>
      `削除されませんでした。ファイル ${path} に問題があります。修正してから、もう一度お試しください。`,
    deleteChanged: 'アプリの外で変更があったため、削除されませんでした。確認してから、もう一度お試しください。',
    saveError: '保存できませんでした。ディスクの空き容量と、vaultのフォルダーに書き込めるかを確認してください。',
    deleteError: 'ゴミ箱に移動できませんでした。何も削除されていません。',
    moveBlocked: (path) =>
      `カードは移動されませんでした。ファイル ${path} に問題があります。修正してから、もう一度お試しください。`,
    moveChanged: 'アプリの外で変更があったため、カードは移動されませんでした。確認してから、もう一度お試しください。',
    moveError: 'カードを移動できませんでした。vaultのフォルダーに書き込めるかを確認してください。',
  },

  unsaved: {
    title: '保存せずに移動しますか？',
    closeTitle: '保存せずに閉じますか？',
    description: 'この画面の変更は失われます。',
    closeDescription: '開いている画面の変更は失われます。',
    stay: '編集を続ける',
    leave: '保存せずに移動',
    close: '保存せずに閉じる',
  },

  navigation: {
    label: 'メイン',
    home: 'ホーム',
    review: '復習',
    stories: 'ストーリー',
    decks: 'デッキ',
    listening: 'MAR',
    settings: '設定',
  },

  shortcuts: {
    title: 'キーボードショートカット',
    general: '全般',
    browsing: 'デッキをめくるとき',
    story: 'ストーリー',
    actions: {
      replay: '音声をもう一度再生',
      edit: 'カードまたはストーリーを編集',
      help: 'この一覧を表示',
      rate: '回答する',
      browse: '前のカードと次のカード',
      fontSize: '文字を小さく・大きく',
      resetFont: '文字の大きさを元に戻す',
    },
  },

  audio: {
    group: (owner = '') => `${owner}音声`,
    current: (name) => `音声：${name}`,
    dropHint: 'ここに音声をドラッグするか、',
    clickHint: 'クリックして選択',
    formats: '任意：MP3、M4A、OGG、OPUS、WAV、FLAC',
    choose: (owner = '') => `${owner}音声を選択`,
    replace: (owner = '') => `${owner}音声を変更`,
    remove: (owner = '') => `${owner}音声を外す`,
    chooseError: '音声を選択できませんでした。',
    dropToAttach: 'ドロップして追加',
    dropToReplace: 'ドロップして変更',
    dropRefusals: {
      'many-files': 'ファイルは1つずつドロップしてください。',
      folder: 'フォルダーではなく、音声ファイルをドロップしてください。',
      missing: 'ファイルが見つかりません。もう一度試すか、選択ボタンを使ってください。',
      unsupported: 'この種類のファイルは使えません。MP3、M4A、OGG、OPUS、WAV、FLACのいずれかを使ってください。',
    },
    play: (label) => `${label}を再生`,
    pause: (label) => `${label}を一時停止`,
    seek: (label) => `${label}の再生位置`,
    speed: (label) => `${label}の再生速度`,
    time: (time, duration) => `${time} / ${duration}`,
    playError: '音声が見つからないか、再生できません。',
    dialogTitle: '音声を選択',
    dialogButton: 'この音声を使う',
    fileType: '音声',
    ofCard: 'カードの音声',
    ofCardAt: (position) => `カード${position}の音声`,
    ofPart: (position) => `パート${position}の音声`,
    ofStory: 'ストーリーの音声',
    storyOwner: 'ストーリーの',
    partOwner: (position) => `パート${position}の`,
  },

  dashboard: {
    title: '今日も学ぼう！',
    decksDescription: 'デッキとカードを作成、編集できます。',
    openDecks: 'デッキを見る',
  },

  vaults: {
    welcome: '始めましょうか？',
    welcomeDescription: '言語ごとに、パソコン上のフォルダーであるvaultを1つ使います。',
    create: 'vaultを作成',
    openFolder: 'フォルダーを開く',
    recent: '最近使ったvault',
    removeRecent: (name) => `${name}をリストから外す`,
    removeRecentHint: 'リストから外します。フォルダーは削除されません。',
    newTitle: '新しいvault',
    namePlaceholder: '例：英語',
    chooseFolder: 'フォルダーを選択',
    folderHint: 'ファイルは選択したフォルダーに直接保存されます。空のフォルダーを選んでください。',
    folderRequired: 'vaultのフォルダーを選択してください。',
    createError: 'このフォルダーにvaultを作成できませんでした。書き込めるかを確認してください。',
    refusals: {
      'empty-name': 'vaultの名前を入力してください。',
      'folder-missing': '選択したフォルダーはもう存在しません。別のフォルダーを選択してください。',
      'folder-occupied': 'フォルダーに他のファイルがあります。空のフォルダーを選択してください。',
      'already-a-vault': 'このフォルダーはすでにvaultです。「フォルダーを開く」から開いてください。',
    },
    newFolderDialogTitle: '新しいvaultのフォルダーを選択',
    newFolderDialogButton: 'このフォルダーを使う',
    openDialogTitle: 'vaultを開く',
    current: (name) => `Vault：${name}`,
    opened: '現在のvault',
    switch: 'vaultを切り替え',
    switchTo: '切り替え先',
    opening: (name) => `「${name}」を開いています`,
    checking: 'ファイルを確認しています…',
    phases: {
      copying: 'ファイルをコピーしています',
      reading: 'ファイルを読み込んでいます',
      scheduling: '復習の予定を計算しています',
    },
    progress: (phase, done, total) => `${phase}：${number(done)} / ${number(total)}`,
    openFailed: (name) => `「${name}」を開けませんでした`,
    tryAgain: 'もう一度試す',
    dismissProblem: '通知を閉じる',
    problems: {
      'folder-missing': () =>
        'フォルダーが見つかりませんでした。USBメモリーや別のディスクにある場合は、接続してからもう一度お試しください。',
      'backup-copy': () =>
        'このフォルダーはバックアップです。ここで開くと内容が変わってしまいます。ドキュメントなど別の場所にコピーして、そちらを開いてください。',
      'not-a-vault': () => 'このフォルダーはvaultではありません。mairu.jsonファイルがありません。',
      'git-conflict': () =>
        'mairu.jsonファイルでgitの競合が起きています。競合を解決してから、もう一度お試しください。',
      'newer-format': () =>
        'このvaultは新しいバージョンのMairúで作成されました。開くにはアプリを更新してください。',
      'invalid-settings': (detail) =>
        `mairu.jsonファイル${detail ? `の項目「${detail}」` : ''}にエラーがあります。修正してから、もう一度お試しください。`,
      unreadable: (detail) => `mairu.jsonファイルを読み込めませんでした${aside(detail)}。`,
      unexpected: (detail) => `問題が発生しました${detail ? `：${detail}` : '。'}`,
    },
  },

  settings: {
    title: '設定',
    appearance: '外観',
    appearanceDescription: '選択はすべてのvaultに適用され、アプリを開き直しても維持されます。',
    theme: 'テーマ',
    themes: { light: 'ライト', dark: 'ダーク', system: 'システムに合わせる' },
    toLight: 'ライトテーマに切り替え',
    toDark: 'ダークテーマに切り替え',
    themeNotSaved:
      'テーマは変わりましたが、選択を保存できませんでした。ディスクの空き容量を確認して、もう一度選択してください。',
    language: '言語',
    languageDescription:
      '変わるのはアプリの表示だけです。ストーリー、メモ、カードはそのままです。MARの日付欄は、アプリを開き直すと変わります。',
    systemLanguage: 'システムに合わせる',
    languageNotSaved:
      '言語は変わりましたが、選択を保存できませんでした。ディスクの空き容量を確認して、もう一度選択してください。',
  },

  backups: {
    title: 'バックアップ',
    description:
      '1日に1回、このvaultの文章と履歴をパソコン内の別のフォルダーにコピーし、最新の7件を残します。音声は含まれません。',
    last: '最新のバックアップ',
    first: '最初のバックアップを作成しています…',
    none: 'まだありません',
    openFolder: 'バックアップのフォルダーを開く',
    openFolderError: 'バックアップのフォルダーを開けませんでした。もう一度お試しください。',
    failed: (reason) =>
      `バックアップを作成できませんでした。vaultとこれまでのバックアップに変更はありません。次にこのvaultを開いたときに、もう一度試します。理由：${reason}`,
    restoreTitle: '復元の方法',
    restoreSteps: [
      '戻したい日付のフォルダーを、ドキュメントなど別の場所にコピーします。',
      '元のvaultが残っている場合は、その「audio」フォルダーを新しいフォルダーの中にコピーします。',
      'vaultのメニューで「フォルダーを開く」を選び、新しいフォルダーを選択します。',
    ],
  },

  problems: {
    title: '問題のあるファイル',
    description:
      '読み込めないものは除外され、アプリがファイルを勝手に修正することはありません。修正後にこのウィンドウに戻ると、リストから消えます。',
    none: '問題は見つかりませんでした。',
    count: (files) => `問題のあるファイル：${number(files)}件`,
    showAll: 'すべて表示',
    noticeDescription: 'vaultの他の部分は通常どおり使えます。',
    open: '問題を見る',
    atLine: (path, line) => `${path}、${line}行目`,
    sameId: '同じidのファイル：',
    openLocation: '場所を開く',
    openLocationOf: (path) => `${path} の場所を開く`,
    loadError: 'vaultの問題を確認できませんでした。アプリを閉じて、もう一度開いてください。',
    locationError: '場所を開けませんでした。ファイルが移動または削除された可能性があります。',
    index: 'インデックス',
    indexDescription:
      'リストや復習日がおかしいときは、vault全体を読み込み直せます。vaultのファイルは変更されません。',
    rebuild: 'インデックスを再構築',
    rebuilding: 'インデックスを再構築しています…',
    rebuilt: 'インデックスを再構築しました。',
    rebuildError:
      'インデックスを再構築できませんでした。vaultのファイルに変更はありません。ディスクの空き容量を確認して、もう一度お試しください。',
    reasons: {
      'git-conflict': () =>
        'gitがこのファイルの2つの変更を統合できませんでした。ファイルを開いて残す内容を選び、<<<<<<<、=======、>>>>>>> で始まる行を削除してください。',
      'duplicate-id': (detail) =>
        `このストーリーの2つのパートが同じidを使っています${aside(detail)}。どちらかのidを変更してください。`,
      'invalid-encoding': () =>
        'ファイルがUTF-8ではありません。テキストエディターで開き、UTF-8で保存してください。',
      'invalid-frontmatter': () =>
        'ファイルの先頭、--- の行の間が不完全か、エラーがあります。テキストエディターで修正してください。',
      'invalid-json': () => '内容がJSON形式ではありません。テキストエディターで修正してください。',
      'invalid-field': (detail) =>
        `項目${detail ? `「${detail}」` : ''}がないか、アプリが理解できない値です。テキストエディターで修正してください。`,
      'invalid-marker': (detail) =>
        `ストーリーのパートの目印にエラーがあります${detail ? `：${detail}` : ''}。テキストエディターで修正してください。`,
      'ambiguous-text': () =>
        'この内容は、変えてしまうおそれなく読み込むことができません。テキストエディターで確認してください。',
      'newer-format': () =>
        'このファイルは新しいバージョンのMairúで作成されました。使うにはアプリを更新してください。',
      missing: () => '読み込み中にファイルがなくなりました。このウィンドウに戻ると、もう一度確認します。',
      unreadable: (detail) =>
        `ファイルまたはフォルダーを読み込めませんでした${aside(detail)}。アクセス権があるか、他のプログラムが使っていないかを確認してください。`,
    },
    duplicateInOtherFile:
      '別のファイルが同じidを使っていて、どちらを使うか判断できません。1つだけ残し、他はvaultのフォルダーの外に移してください。',
  },

  review: {
    label: '復習',
    decks: { today: '今日のデッキ', again: '今日もう一度' },
    dueToday: () => '枚のカードを今日復習',
    start: '復習する',
    nothing: '今は復習するカードがありません。',
    skipped: () => '枚のスキップしたカード',
    startSkipped: 'もう一度',
    close: '復習を閉じる',
    undo: '最後の回答を取り消す',
    progress: 'セッションの進み具合',
    front: '表',
    back: '裏',
    audioOnly: '音声のみ',
    noBack: '裏なし',
    showBack: '裏を見る',
    spaceKey: 'スペース',
    answers: '回答',
    ratings: {
      1: { name: 'スキップ', meaning: '思い出せなかった' },
      2: { name: '難しい', meaning: 'かなり苦労した' },
      3: { name: '普通', meaning: '少し苦労した' },
      4: { name: '簡単', meaning: 'すぐに思い出せた' },
    },
    hardHint: '「難しい」は思い出せたときの回答です。忘れていたら「スキップ」を使ってください。',
    loadError: '復習のカードを読み込めませんでした。アプリを閉じて、もう一度開いてください。',
    answerChanged: 'カードが変更されたか、別の場所で回答済みのため、この回答は保存されませんでした。',
    finished: '復習完了',
    emptyDeck: 'このデッキに残っているカードはありません',
    allDone: '今日の復習が終わりました。',
    todayDone: '今日のカードすべてに回答しました。',
    todayPending: '今日のデッキにまだカードがあります。',
    reviewedCards: () => '復習したカード',
    pendingAgain: '今日もう一度',
    pendingToday: '今日のデッキに残り',
    reviewSkipped: (cards) => `スキップした${number(cards)}枚を復習`,
    backHome: 'ホームに戻る',
  },

  decks: {
    title: 'デッキ',
    count: (decks) => `${number(decks)}件のデッキ`,
    search: 'デッキを検索',
    storyFilter: 'リンクしたストーリー',
    anyStory: 'すべてのデッキ',
    new: '新しいデッキ',
    edit: 'デッキを編集',
    delete: 'デッキを削除',
    more: 'デッキのその他の操作',
    empty: 'デッキはまだありません',
    emptyDescription: '最初のデッキを作成して、カードを入れましょう。',
    back: 'デッキ一覧に戻る',
    missing: 'このデッキはvaultにもう存在しません。',
    stories: 'デッキのストーリー',
    description: '説明（任意）',
    linkedStories: 'リンクしたストーリー（任意）',
    loadError: 'デッキを読み込めませんでした。アプリを閉じて、もう一度開いてください。',
    deleteTitle: (name) => `「${name}」を削除しますか？`,
    deleteDescription: (total) => {
      if (total === 0) return 'デッキは空です。システムのゴミ箱に移動します。'
      return `デッキと${cards(total)}をシステムのゴミ箱に移動します。`
    },
    refusals: {
      'empty-name': 'デッキの名前を入力してください。',
      'empty-card': 'カードの表を入力するか、音声を選択してください。',
      'marker-in-text':
        '表に <!-- back --> だけの行があります。アプリが裏との区切りに使う行なので、削除してください。',
      'audio-missing': '選択した音声はもう存在しません。別の音声を選択してください。',
      'audio-unsupported': 'この種類の音声は使えません。MP3、M4A、OGG、OPUS、WAV、FLACのいずれかを使ってください。',
    },
  },

  cards: {
    list: 'カード',
    count: cards,
    search: 'カードを検索',
    new: '新しいカード',
    edit: 'カードを編集',
    create: 'カードを作成',
    created: (total) => `${cards(total)}を作成しました`,
    editAt: (position) => `カード${position}を編集`,
    moreAt: (position) => `カード${position}のその他の操作`,
    move: '移動…',
    delete: 'カードを削除',
    moveTitle: 'どのデッキに移動しますか？',
    noOtherDeck: 'このvaultには他のデッキがありません。カードを移動するには、「デッキ」で新しく作成してください。',
    noDeckFound: (search) => `「${search}」に一致するデッキはありません。`,
    moved: (deck) => `「${deck}」に移動しました`,
    undoMove: '元に戻す',
    deleteTitle: 'このカードを削除しますか？',
    empty: 'このデッキにはまだカードがありません',
    emptyDescription: '「新しいカード」から最初のカードを作成しましょう。',
  },

  browse: {
    back: 'ストーリーに戻る',
    empty: 'このデッキにはカードがありません。',
    previous: '前へ',
    next: '次へ',
  },

  stories: {
    title: 'ストーリー',
    count: (stories) => `${number(stories)}件のストーリー`,
    parts,
    search: 'ストーリーを検索',
    statusFilter: '状態',
    statusOptions: { all: 'すべて', new: '未読', reading: '読書中', finished: '読了' },
    new: '新しいストーリー',
    edit: 'ストーリーを編集',
    delete: 'ストーリーを削除',
    more: 'ストーリーのその他の操作',
    empty: 'ストーリーはまだありません',
    emptyDescription: '最初のストーリーを書くか、貼り付けましょう。デッキは必要ありません。',
    createFirst: '最初のストーリーを作成',
    others: 'その他のストーリー',
    openAll: 'すべて見る',
    back: 'ストーリー一覧に戻る',
    missing: 'このストーリーはvaultにもう存在しません。',
    loadError: 'ストーリーを読み込めませんでした。アプリを閉じて、もう一度開いてください。',
    statuses: { new: '未読', reading: '読書中', finished: '読了' },
    actions: { new: '読む', reading: '続きを読む', finished: 'ストーリーを開く' },
    progress: (read, total) => `${parts(total)}中${number(read)}パート読了`,
    rereadInvite: 'もう一度読んでみませんか？',
    allRead: 'すべてのパートを読みました。',
    stoppedAt: (position, total) => `${parts(total)}中、パート${number(position)}まで進みました。`,
    unread: (unread) =>
      `まだ読んでいないパートが${number(unread)}つあります。今読了にしても、後で再開できます。`,
    studyChanged:
      'ストーリーが変更されたか、別の場所で記録済みのため、保存されませんでした。確認してから、もう一度お試しください。',
    deleteTitle: (title) => `「${title}」を削除しますか？`,
    deleteDescription: (notes) => {
      const removed = notes === 0 ? 'ストーリーとそのパート' : `ストーリーとそのパート、${number(notes)}件のメモ`
      return `${removed}をシステムのゴミ箱に移動します。リンクしたデッキは残ります。`
    },
    refusals: {
      'empty-title': 'ストーリーのタイトルを入力してください。',
      'no-parts': 'ストーリーには少なくとも1つのパートが必要です。',
      'empty-part': 'どのパートにも文章か音声が必要です。空のパートに入力するか、削除してください。',
      'marker-in-text':
        '文章に <!-- part: で始まる行があります。アプリがパートの区切りに使う行なので、削除してください。',
      'audio-missing': '選択した音声の1つがもう存在しません。別の音声を選択してください。',
      'audio-unsupported':
        '音声の1つが使えない種類です。MP3、M4A、OGG、OPUS、WAV、FLACのいずれかを使ってください。',
    },
  },

  reading: {
    smallerFont: '文字を小さく',
    largerFont: '文字を大きく',
    fontNotSaved: '文字の大きさを保存できませんでした。',
    showNotes: 'メモを表示',
    hideNotes: 'メモを隠す',
    showNotesWithDraft: 'メモを表示：保存していない文章があります',
    notesNotSaved: 'メモの表示の設定を保存できませんでした。',
    progress: '進み具合',
    start: '始める',
    reopen: '再開',
    reread: '読み直す',
    finish: '読了にする',
    finishTitle: '全部読まずに読了にしますか？',
    end: 'ストーリーの終わり',
    finished: 'ストーリー読了！',
    finishInvite: 'すべてのパートを読みました。読了にしますか？',
    decks: 'ストーリーのデッキ',
    browse: 'めくる',
    browseDeck: (name) => `${name}をめくる`,
    parts: 'パート',
    part: (position) => `パート${position}`,
    current: '現在地',
    read: '読んだ',
    markAsRead: '読んだことにする',
    partRead: (position) => `パート${position}：読んだ`,
    markPartAsRead: (position) => `パート${position}：読んだことにする`,
  },

  editor: {
    title: 'タイトル',
    parts: 'パート',
    modes: { write: '編集', preview: 'プレビュー' },
    moveUp: (position) => `パート${position}を上へ`,
    moveDown: (position) => `パート${position}を下へ`,
    deletePart: (position) => `パート${position}を削除`,
    partText: (position) => `パート${position}の文章`,
    moved: (position) => `パート${position}になりました`,
    noText: '文章なし',
    addPart: 'パートを追加',
    markdownHint: '文章ではMarkdownが使えます。Ctrl + Enterで保存します。',
    create: 'ストーリーを作成',
    deletePartTitle: (position) => `パート${position}を削除しますか？`,
    deletePartDescription: '文章がエディターから消えます。ストーリーが変わるのは、保存したときだけです。',
    lostNotes: (notes) => `${number(notes)}件のメモが、引用付きでストーリーの付箋になります。`,
    lostHighlights: (highlights) => `メモのない${number(highlights)}件のハイライトは、場所を失います。`,
    split: '文章を分割',
    splitText: '全文',
    splitHint: '空の行ごとに新しいパートになります。',
    splitResult: (total) => `${parts(total)}になります。`,
    splitConfirm: '最後に追加',
  },

  notes: {
    title: 'メモ',
    highlights: 'ハイライト',
    noHighlights: '文章の一部を選択すると、ハイライトできます。',
    removeHighlight: 'ハイライトを外す',
    removeHighlightOf: (quote) => `ハイライト「${quote}」を外す`,
    removeTitle: 'このハイライトを外しますか？',
    removeDescription:
      'ハイライトとそのメモをシステムのゴミ箱に移動します。ストーリーの文章は変わりません。',
    removed: 'ハイライトを外しました。',
    highlighted: 'ハイライトしました。',
    highlightOf: (quote) => `ハイライト：${quote}`,
    newHighlight: '新しいハイライト',
    note: 'メモ',
    noNote: 'このハイライトにはメモがありません。',
    editNote: 'メモを編集',
    addNote: 'メモを追加',
    yourNote: 'メモ（Markdown）',
    selection: '選択した文章',
    highlight: 'ハイライト',
    annotate: 'メモも付ける',
    inPart: (position) => `パート${position}`,
    inPartWithNote: (position) => `パート${position}・メモあり`,
    lost: '場所が見つかりません',
    lostWithNote: '該当箇所が見つかりません・メモあり',
    loadError: 'ハイライトを読み込めませんでした。アプリを閉じて、もう一度開いてください。',
    stickies: '付箋',
    noStickies: 'ストーリー全体についてメモを残せます。',
    newSticky: '新しい付箋',
    yourSticky: '付箋（Markdown）',
    editSticky: '付箋を編集',
    deleteSticky: '付箋を削除',
    deleteStickyTitle: 'この付箋を削除しますか？',
    stickySaved: '付箋を保存しました。',
    stickyCreated: '付箋を作成しました。',
    stickyDeleted: '付箋を削除しました。',
    stickiesLoadError: '付箋を読み込めませんでした。アプリを閉じて、もう一度開いてください。',
    refusals: {
      'empty-selection': '文章の一部を選択してください。',
      'empty-note': '付箋に何か書いてください。',
      overlap: 'この部分はすでにハイライトされています。クリックするとメモが開きます。',
      'marker-in-text': '文章に、アプリがパートの区切りに使う行があります。その行を削除してください。',
    },
  },

  listening: {
    title: 'MAR',
    week: '今週',
    month: '今月',
    period: (start, end) => `${format.day(start)}～${format.day(end)}`,
    open: 'セッションを見る',
    byDay: '日ごとのMAR',
    ofListening: 'MARの時間',
    duration: (total) => {
      const [hours, minutes] = [Math.floor(total / 60), total % 60]
      if (hours === 0) return `${minutes}分`
      return minutes === 0 ? `${number(hours)}時間` : `${number(hours)}時間${minutes}分`
    },
    register: 'MARを記録',
    edit: 'MARの記録を編集',
    sessions: 'セッション',
    sessionList: 'MARのセッション',
    count: (sessions) => `${number(sessions)}件のセッション`,
    empty: 'まだ記録がありません。',
    emptyDescription: '学習中の言語で何か聞きましたか？最初のセッションを記録しましょう。',
    editAt: (position) => `セッション${position}を編集`,
    deleteAt: (position) => `セッション${position}を削除`,
    deleteTitle: 'このセッションを削除しますか？',
    deleteDescription: '集計から外れ、システムのゴミ箱に移動します。',
    comprehensionOf: (level) => `理解度 ${level} / 5`,
    fields: {
      title: 'タイトル',
      link: 'リンク',
      minutes: '時間（分）',
      date: '日付',
      comprehension: '理解度：1（ほとんど分からない）～5（ほぼ全部分かる）',
      notes: '印象に残ったこと（任意）',
    },
    confirm: '記録',
    loadError: 'MARのセッションを読み込めませんでした。アプリを閉じて、もう一度開いてください。',
    refusals: {
      'empty-session': 'タイトルかリンクを入力してください。',
      'invalid-link': 'リンクは http:// または https:// で始まる完全なアドレスにしてください。',
      'invalid-date': '正しい日付を選択してください。',
      'future-date': '未来の日付は選べません。',
      'invalid-minutes': '時間は1以上の整数で、分単位で入力してください。',
      'invalid-comprehension': '理解度を1から5の中から選択してください。',
      'marker-in-text': 'この文章はそのままでは保存できません。変更してから、もう一度お試しください。',
    },
  },
}
