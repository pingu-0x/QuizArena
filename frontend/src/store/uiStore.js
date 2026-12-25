import { create } from 'zustand';

export const useUiStore = create((set) => ({
  coldStartWaiting: false,
  setColdStartWaiting: (value) => set({ coldStartWaiting: value }),
}));
