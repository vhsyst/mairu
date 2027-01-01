import { ipcMain } from 'electron'
import { changeStoryStatus } from '../../application/stories/change-story-status'
import { createStory } from '../../application/stories/create-story'
import { deleteStory } from '../../application/stories/delete-story'
import { editStory } from '../../application/stories/edit-story'
import { listStories } from '../../application/stories/list-stories'
import { markPart } from '../../application/stories/mark-part'
import { showStory } from '../../application/stories/show-story'
import { showTodayStories } from '../../application/stories/show-today-stories'
import type { StoryInput as FileStoryInput } from '../../application/stories/story-content'
import { createId } from '../../infrastructure/vault/create-id'
import {
  type DeleteOutcome,
  IPC_CHANNELS,
  type SaveStoryOutcome,
  type SeenStory,
  type StoryDetails,
  type StoryInput,
  type StoryStatusChange,
  type StorySummary,
  type StoryVersions,
  type StudyStoryOutcome,
  type TodayStories,
} from '../../shared/ipc'
import type { OpenVault } from '../open-vault'
import type { ChosenAudios } from './audio'
import { boolean, number, text } from './input'
import { renderedParts } from './rendered-parts'
import { runItemAction } from './run-item-action'

export function registerStoriesIpc(vaults: OpenVault, audios: ChosenAudios): void {
  const creation = { now: () => new Date(), newId: createId }

  const storyInput = (input: unknown): FileStoryInput => {
    const { title, audio, parts } = input as StoryInput
    if (!Array.isArray(parts)) throw new Error('Partes inválidas')
    return {
      title: text(title),
      audio: audios.toFileChange(audio),
      parts: parts.map((part: StoryInput['parts'][number]) => ({
        id: part.id === null ? null : text(part.id),
        text: text(part.text),
        audio: audios.toFileChange(part.audio),
        translation: text(part.translation),
      })),
    }
  }

  ipcMain.handle(IPC_CHANNELS.listStories, (): StorySummary[] => {
    const { parts } = vaults
    return parts ? listStories(parts.index) : []
  })
  ipcMain.handle(IPC_CHANNELS.showTodayStories, (): TodayStories => {
    const { parts } = vaults
    if (!parts) return { recommended: null, others: [] }
    return showTodayStories({ index: parts.index, dayStart: parts.reviewLimits.dayStart, now: creation.now })
  })
  ipcMain.handle(IPC_CHANNELS.showStory, (_event, id: unknown): StoryDetails | null => {
    const { parts } = vaults
    return parts ? showStory(parts.index, text(id)) : null
  })
  ipcMain.handle(IPC_CHANNELS.createStory, (_event, input: unknown) => {
    const story = storyInput(input)
    return runItemAction<SaveStoryOutcome>(vaults, (deps) => createStory({ ...deps, ...creation }, story))
  })
  ipcMain.handle(IPC_CHANNELS.editStory, (_event, versions: unknown, input: unknown, texts: unknown) => {
    const story = { ...storyVersions(versions), ...storyInput(input), texts: renderedParts(texts) }
    return runItemAction<SaveStoryOutcome>(vaults, (deps) => editStory({ ...deps, ...creation }, story))
  })
  ipcMain.handle(IPC_CHANNELS.deleteStory, (_event, versions: unknown, notes: unknown) => {
    const story = { ...storyVersions(versions), notes: number(notes) }
    return runItemAction<DeleteOutcome>(vaults, (deps) => deleteStory(deps, story))
  })
  ipcMain.handle(IPC_CHANNELS.markPart, (_event, story: unknown, position: unknown, read: unknown) => {
    const input = { ...seenStory(story), position: number(position), read: boolean(read) }
    return runItemAction<StudyStoryOutcome>(vaults, (deps) => markPart({ ...deps, ...creation }, input))
  })
  ipcMain.handle(IPC_CHANNELS.changeStoryStatus, (_event, story: unknown, change: unknown) => {
    const input = { ...seenStory(story), change: statusChange(change) }
    return runItemAction<StudyStoryOutcome>(vaults, (deps) => changeStoryStatus({ ...deps, ...creation }, input))
  })
}

function storyVersions(value: unknown): StoryVersions {
  const { id, revision, translationRevision } = value as StoryVersions
  return {
    id: text(id),
    revision: text(revision),
    translationRevision: translationRevision === null ? null : text(translationRevision),
  }
}

function seenStory(value: unknown): SeenStory {
  const { id, revision, progressVersion } = value as SeenStory
  return { id: text(id), revision: text(revision), progressVersion: text(progressVersion) }
}

function statusChange(value: unknown): StoryStatusChange {
  if (value !== 'start' && value !== 'finish' && value !== 'reopen' && value !== 'reread')
    throw new Error('Mudança de estado inválida')
  return value
}
