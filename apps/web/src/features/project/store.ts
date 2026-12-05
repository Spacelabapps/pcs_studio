import { buildModel, createEmptyModel, type ModelDerived, type ProjectModel } from '@nocturne/core'
import { applyPatches, enablePatches, produceWithPatches, type Patch } from 'immer'
import { create } from 'zustand'
import { bindProject, queuePersist, queueSync } from './sync'

enablePatches()

const initialModel = createEmptyModel()

export interface ProjectState {
  model: ProjectModel
  derived: ModelDerived
  revision: number
  dirty: boolean
  projectId: string | null
  history: Patch[][]
  future: Patch[][]
  load: (model: ProjectModel) => void
  mutate: (recipe: (draft: ProjectModel) => void) => void
  markSaved: (revision?: number) => void
  undo: () => void
  redo: () => void
}

export const useProject = create<ProjectState>((set, get) => ({
  model: initialModel,
  derived: buildModel(initialModel),
  revision: 1,
  dirty: false,
  projectId: null,
  history: [],
  future: [],

  load: (model) => {
    bindProject(model.id)
    set({
      model,
      derived: buildModel(model),
      revision: model.revision,
      dirty: false,
      projectId: model.id,
      history: [],
      future: [],
    })
  },

  mutate: (recipe) => {
    const [next, patches, inverse] = produceWithPatches(get().model, recipe)
    if (patches.length === 0) return
    set({
      model: next,
      derived: buildModel(next), // синхронно, ~1–3 мс
      history: [...get().history.slice(-49), inverse],
      future: [],
      dirty: true,
    })
    queueSync(patches)
    queuePersist(next) // дебаунс 600 мс → projects.params + projects.layout
  },

  markSaved: (revision) => {
    set((state) => ({ dirty: false, revision: revision ?? state.revision + 1 }))
  },

  undo: () => {
    const inverse = get().history.at(-1)
    if (!inverse) return
    const [next, , forward] = produceWithPatches(get().model, (draft) => {
      applyPatches(draft, inverse)
    })
    set({
      model: next,
      derived: buildModel(next),
      history: get().history.slice(0, -1),
      future: [...get().future, forward],
      dirty: true,
    })
    queueSync(inverse)
    queuePersist(next)
  },

  redo: () => {
    const forward = get().future.at(-1)
    if (!forward) return
    const [next, , inverse] = produceWithPatches(get().model, (draft) => {
      applyPatches(draft, forward)
    })
    set({
      model: next,
      derived: buildModel(next),
      future: get().future.slice(0, -1),
      history: [...get().history, inverse],
      dirty: true,
    })
    queueSync(forward)
    queuePersist(next)
  },
}))
