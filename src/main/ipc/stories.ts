import { ipcMain } from 'electron'
import { createStory } from '../../application/stories/create-story'
import { deleteStory } from '../../application/stories/delete-story'
import { editStory } from '../../application/stories/edit-story'
import { listStories } from '../../application/stories/list-stories'
import { showStory } from '../../application/stories/show-story'
import type { StoryInput as FileStoryInput } from '../../application/stories/story-content'
import { createId } from '../../infrastructure/vault/create-id'
import {
  type DeleteOutcome,
  IPC_CHANNELS,
  type SaveStoryOutcome,
  type StoryDetails,
  type StoryInput,
  type StorySummary,
} from '../../shared/ipc'
import type { OpenVault } from '../open-vault'
import type { ChosenAudios } from './audio'
import { number, text } from './input'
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
      })),
    }
  }

  ipcMain.handle(IPC_CHANNELS.listStories, (): StorySummary[] => {
    const { parts } = vaults
    return parts ? listStories(parts.index) : []
  })
  ipcMain.handle(IPC_CHANNELS.showStory, (_event, id: unknown): StoryDetails | null => {
    const { parts } = vaults
    return parts ? showStory(parts.index, text(id)) : null
  })
  ipcMain.handle(IPC_CHANNELS.createStory, (_event, input: unknown) => {
    const story = storyInput(input)
    return runItemAction<SaveStoryOutcome>(vaults, (deps) => createStory({ ...deps, ...creation }, story))
  })
  ipcMain.handle(IPC_CHANNELS.editStory, (_event, id: unknown, revision: unknown, input: unknown) => {
    const story = { id: text(id), revision: text(revision), ...storyInput(input) }
    return runItemAction<SaveStoryOutcome>(vaults, (deps) => editStory(deps, story))
  })
  ipcMain.handle(IPC_CHANNELS.deleteStory, (_event, id: unknown, revision: unknown, notes: unknown) => {
    const story = { id: text(id), revision: text(revision), notes: number(notes) }
    return runItemAction<DeleteOutcome>(vaults, (deps) => deleteStory(deps, story))
  })
}
