import { create } from 'zustand'

export type AppMode = 'photo' | 'scene'

interface UIStore {
  mode: AppMode
  setMode: (m: AppMode) => void
}

export const useUIStore = create<UIStore>((set) => ({
  mode: 'photo',
  setMode: (mode) => set({ mode }),
}))
