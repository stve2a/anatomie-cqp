import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Theme } from '../data/types'

export interface Reponse { t: number; theme: Theme; item: string; libelle: string; ok: boolean }
export interface Carte { facilite: number; intervalle: number; echeance: number; reps: number; echecs: number }

interface Etat {
  reponses: Reponse[]
  jours: string[]
  cartes: Record<string, Carte>
  enregistrer: (theme: Theme, item: string, libelle: string, ok: boolean) => void
  noterCarte: (id: string, note: 0 | 1 | 2) => void
  reinitialiser: () => void
}

export function jourLocal(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const JOUR = 86400000

function stockageSur() {
  try {
    const k = '__test__'
    localStorage.setItem(k, '1')
    localStorage.removeItem(k)
    return localStorage
  } catch {
    const m = new Map<string, string>()
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
  }
}

export const useProgression = create<Etat>()(
  persist(
    (set) => ({
      reponses: [],
      jours: [],
      cartes: {},
      enregistrer: (theme, item, libelle, ok) =>
        set((s) => {
          const j = jourLocal()
          return {
            reponses: [...s.reponses, { t: Date.now(), theme, item, libelle, ok }].slice(-4000),
            jours: s.jours.includes(j) ? s.jours : [...s.jours, j],
          }
        }),
      /** Répétition espacée (inspirée de SM-2). 0 = raté, 1 = difficile, 2 = facile. */
      noterCarte: (id, note) =>
        set((s) => {
          const c: Carte = s.cartes[id] ?? { facilite: 2.5, intervalle: 0, echeance: 0, reps: 0, echecs: 0 }
          const n = { ...c, reps: c.reps + 1 }
          if (note === 0) {
            n.echecs++
            n.facilite = Math.max(1.3, c.facilite - 0.2)
            n.intervalle = 0
            n.echeance = Date.now() + 60_000
          } else if (note === 1) {
            n.facilite = Math.max(1.3, c.facilite - 0.15)
            n.intervalle = Math.max(1, Math.round(c.intervalle * 1.2))
            n.echeance = Date.now() + n.intervalle * JOUR
          } else {
            n.facilite = c.facilite + 0.05
            n.intervalle = c.intervalle === 0 ? 1 : c.intervalle === 1 ? 3 : Math.round(c.intervalle * c.facilite)
            n.echeance = Date.now() + n.intervalle * JOUR
          }
          const j = jourLocal()
          return { cartes: { ...s.cartes, [id]: n }, jours: s.jours.includes(j) ? s.jours : [...s.jours, j] }
        }),
      reinitialiser: () => set({ reponses: [], jours: [], cartes: {} }),
    }),
    { name: 'anatomie-cqp-progression', version: 1, storage: createJSONStorage(stockageSur) },
  ),
)

export function serieDeJours(jours: string[]) {
  const set = new Set(jours)
  const d = new Date()
  if (!set.has(jourLocal(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(jourLocal(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
