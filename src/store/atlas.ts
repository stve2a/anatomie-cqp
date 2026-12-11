import { create } from 'zustand'
import type { Calque, VueRegion } from '../data/types'
import { calques } from '../lib/anatomie'

export interface Selection { cle: string; cote: string }
export type EtatCalques = Record<Calque, { visible: boolean; opacite: number }>

export type DemandeCamera =
  | { id: number; type: 'structure'; cle: string; cote: string; marge?: number; orienter?: boolean; attaches?: boolean }
  | { id: number; type: 'vue'; vue: VueRegion }
  | { id: number; type: 'global'; azimut: number }

export const calquesParDefaut = (): EtatCalques =>
  Object.fromEntries(calques.map((c) => [c.id, { visible: c.visible, opacite: c.opacite }])) as EtatCalques

interface Etat {
  calques: EtatCalques
  selection: Selection | null
  masques: string[]
  isole: Selection | null
  attaches: boolean
  camera: DemandeCamera | null
  setCalque: (id: Calque, patch: Partial<{ visible: boolean; opacite: number }>) => void
  selectionner: (s: Selection | null) => void
  masquer: (s: Selection) => void
  isoler: (s: Selection | null) => void
  toutAfficher: () => void
  /** Remet les calques par défaut et réaffiche tout ce qui a été masqué ou isolé. */
  reinitialiserAffichage: () => void
  setAttaches: (v: boolean) => void
  demanderCamera: (d: Omit<Extract<DemandeCamera, { type: 'structure' }>, 'id'> | Omit<Extract<DemandeCamera, { type: 'vue' }>, 'id'> | Omit<Extract<DemandeCamera, { type: 'global' }>, 'id'>) => void
}

let n = 0
export const useAtlas = create<Etat>((set) => ({
  calques: calquesParDefaut(),
  selection: null,
  masques: [],
  isole: null,
  attaches: false,
  camera: null,
  setCalque: (id, patch) => set((s) => ({ calques: { ...s.calques, [id]: { ...s.calques[id], ...patch } } })),
  selectionner: (selection) => set({ selection, attaches: false }),
  masquer: (sel) => set((s) => ({ masques: [...s.masques, sel.cle + '|' + sel.cote], selection: null, attaches: false })),
  isoler: (isole) => set({ isole }),
  toutAfficher: () => set({ masques: [], isole: null, attaches: false }),
  reinitialiserAffichage: () => set({ calques: calquesParDefaut(), masques: [], isole: null, attaches: false }),
  setAttaches: (attaches) => set({ attaches }),
  demanderCamera: (d) => set({ camera: { ...d, id: ++n } as DemandeCamera }),
}))
