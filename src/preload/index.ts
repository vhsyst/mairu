import { contextBridge, ipcRenderer, type IpcRendererEvent, webUtils } from 'electron'
import {
  IPC_CHANNELS,
  type LanguageState,
  type MairuApi,
  type SeenStory,
  type StoryVersions,
  type ThemeState,
  type VaultsState,
} from '../shared/ipc'

/** A tela passa a história inteira, e o texto dela não precisa ir junto. */
const seen = ({ id, revision, progressVersion }: SeenStory): SeenStory => ({ id, revision, progressVersion })
const versions = ({ id, revision, translationRevision }: StoryVersions): StoryVersions => ({
  id,
  revision,
  translationRevision,
})

const api: MairuApi = {
  vaults: {
    getState: () => ipcRenderer.invoke(IPC_CHANNELS.getVaultsState),
    onStateChanged: (listener) => {
      const handle = (_event: IpcRendererEvent, state: VaultsState) => listener(state)
      ipcRenderer.on(IPC_CHANNELS.vaultsStateChanged, handle)
      return () => ipcRenderer.off(IPC_CHANNELS.vaultsStateChanged, handle)
    },
    chooseNewFolder: () => ipcRenderer.invoke(IPC_CHANNELS.chooseNewVaultFolder),
    create: (name) => ipcRenderer.invoke(IPC_CHANNELS.createVault, name),
    openFolder: () => ipcRenderer.invoke(IPC_CHANNELS.openVaultFolder),
    open: (path) => ipcRenderer.invoke(IPC_CHANNELS.openVault, path),
    removeRecent: (path) => ipcRenderer.invoke(IPC_CHANNELS.removeRecentVault, path),
    dismissProblem: () => ipcRenderer.invoke(IPC_CHANNELS.dismissVaultProblem),
    openBackupsFolder: (which) => ipcRenderer.invoke(IPC_CHANNELS.openBackupsFolder, which),
  },
  problems: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.listProblems),
    openLocation: (path) => ipcRenderer.invoke(IPC_CHANNELS.openProblemLocation, path),
    rebuildIndex: () => ipcRenderer.invoke(IPC_CHANNELS.rebuildIndex),
  },
  audio: {
    choose: () => ipcRenderer.invoke(IPC_CHANNELS.chooseAudio),
    // O caminho só existe aqui. Um arquivo criado pela própria tela não tem caminho e é recusado.
    drop: (file) => ipcRenderer.invoke(IPC_CHANNELS.dropAudio, webUtils.getPathForFile(file)),
  },
  search: {
    find: (search, openStoryId) => ipcRenderer.invoke(IPC_CHANNELS.findInVault, search, openStoryId),
    locate: (search, text) => ipcRenderer.invoke(IPC_CHANNELS.locateInText, search, text),
  },
  stories: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.listStories),
    today: () => ipcRenderer.invoke(IPC_CHANNELS.showTodayStories),
    show: (id) => ipcRenderer.invoke(IPC_CHANNELS.showStory, id),
    create: (input) => ipcRenderer.invoke(IPC_CHANNELS.createStory, input),
    edit: (story, input, texts) => ipcRenderer.invoke(IPC_CHANNELS.editStory, versions(story), input, texts),
    delete: (story, notes) => ipcRenderer.invoke(IPC_CHANNELS.deleteStory, versions(story), notes),
    markPart: (story, position, read) => ipcRenderer.invoke(IPC_CHANNELS.markPart, seen(story), position, read),
    changeStatus: (story, change) => ipcRenderer.invoke(IPC_CHANNELS.changeStoryStatus, seen(story), change),
  },
  highlights: {
    list: (storyId, texts) => ipcRenderer.invoke(IPC_CHANNELS.listHighlights, storyId, texts),
    create: (input) => ipcRenderer.invoke(IPC_CHANNELS.createHighlight, input),
  },
  notes: {
    listStickies: (storyId) => ipcRenderer.invoke(IPC_CHANNELS.listStickies, storyId),
    createSticky: (storyId, text) => ipcRenderer.invoke(IPC_CHANNELS.createSticky, storyId, text),
    edit: (id, revision, text) => ipcRenderer.invoke(IPC_CHANNELS.editNote, id, revision, text),
    delete: (id, revision) => ipcRenderer.invoke(IPC_CHANNELS.deleteNote, id, revision),
  },
  theme: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.getTheme),
    change: (theme) => ipcRenderer.invoke(IPC_CHANNELS.changeTheme, theme),
    onChanged: (listener) => {
      const handle = (_event: IpcRendererEvent, state: ThemeState) => listener(state)
      ipcRenderer.on(IPC_CHANNELS.themeChanged, handle)
      return () => ipcRenderer.off(IPC_CHANNELS.themeChanged, handle)
    },
  },
  language: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.getLanguage),
    change: (choice) => ipcRenderer.invoke(IPC_CHANNELS.changeLanguage, choice),
    onChanged: (listener) => {
      const handle = (_event: IpcRendererEvent, state: LanguageState) => listener(state)
      ipcRenderer.on(IPC_CHANNELS.languageChanged, handle)
      return () => ipcRenderer.off(IPC_CHANNELS.languageChanged, handle)
    },
  },
  reading: {
    showFontSize: () => ipcRenderer.invoke(IPC_CHANNELS.showFontSize),
    changeFontSize: (change) => ipcRenderer.invoke(IPC_CHANNELS.changeFontSize, change),
    showNotesVisibility: () => ipcRenderer.invoke(IPC_CHANNELS.showNotesVisibility),
    saveNotesVisibility: (visible) => ipcRenderer.invoke(IPC_CHANNELS.saveNotesVisibility, visible),
  },
  decks: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.listDecks),
    show: (id) => ipcRenderer.invoke(IPC_CHANNELS.showDeck, id),
    create: (input) => ipcRenderer.invoke(IPC_CHANNELS.createDeck, input),
    edit: (id, revision, input) => ipcRenderer.invoke(IPC_CHANNELS.editDeck, id, revision, input),
    delete: (id, cards) => ipcRenderer.invoke(IPC_CHANNELS.deleteDeck, id, cards),
  },
  cards: {
    create: (deckId, text, audio) => ipcRenderer.invoke(IPC_CHANNELS.createCard, deckId, text, audio),
    edit: (id, revision, text, audio) => ipcRenderer.invoke(IPC_CHANNELS.editCard, id, revision, text, audio),
    listClipSources: (owner) => ipcRenderer.invoke(IPC_CHANNELS.listClipSources, owner),
    move: (id, revision, deckId) => ipcRenderer.invoke(IPC_CHANNELS.moveCard, id, revision, deckId),
    delete: (id, revision) => ipcRenderer.invoke(IPC_CHANNELS.deleteCard, id, revision),
  },
  review: {
    show: (deck) => ipcRenderer.invoke(IPC_CHANNELS.showReview, deck),
    answerCard: (cardId, lastReviewAt, rating) =>
      ipcRenderer.invoke(IPC_CHANNELS.answerCard, cardId, lastReviewAt, rating),
    undoAnswer: (answerId) => ipcRenderer.invoke(IPC_CHANNELS.undoAnswer, answerId),
  },
  listening: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.listSessions),
    showSummary: () => ipcRenderer.invoke(IPC_CHANNELS.showListeningSummary),
    create: (input) => ipcRenderer.invoke(IPC_CHANNELS.createSession, input),
    edit: (id, revision, input) => ipcRenderer.invoke(IPC_CHANNELS.editSession, id, revision, input),
    delete: (id, revision) => ipcRenderer.invoke(IPC_CHANNELS.deleteSession, id, revision),
  },
  links: {
    open: (link) => ipcRenderer.invoke(IPC_CHANNELS.openLink, link),
  },
}

contextBridge.exposeInMainWorld('mairu', api)
