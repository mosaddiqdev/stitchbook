import { create } from 'zustand';
import type { Outfit } from './lib/types';

export const useOutfit = create<Outfit & { patch: (p: Partial<Outfit>) => void }>((set) => ({
  gender: 'm', hair: 0, hairColor: '#6b3e26',
  hat: null, shirt: null, shirtColor: '#ffffff',
  pants: null, pantsColor: '#ffebcb', boots: null,
  patch: (p) => set(p),
}));
