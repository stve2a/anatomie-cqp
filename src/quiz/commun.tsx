import type { ReactNode } from 'react'
import type { Structure } from '../data/types'
import { calquesParDefaut, type EtatCalques } from '../store/atlas'

export function Bouton({ children, onClick, variante = 'primaire', disabled, className = '' }: {
  children: ReactNode; onClick?: () => void; variante?: 'primaire' | 'secondaire' | 'neutre'; disabled?: boolean; className?: string
}) {
  const v = variante === 'primaire' ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400' : variante === 'secondaire' ? 'bg-slate-800 text-white hover:bg-slate-700' : 'border border-slate-600 text-white hover:bg-slate-800'
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`min-h-12 rounded-2xl px-5 text-base font-semibold transition disabled:opacity-40 ${v} ${className}`}>
      {children}
    </button>
  )
}

export function EnTete({ titre, onRetour, droite }: { titre: string; onRetour: () => void; droite?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-b border-slate-800 px-3 py-2">
      <button type="button" onClick={onRetour} className="touch-btn grid place-items-center rounded-full text-slate-300 hover:bg-slate-800" aria-label="Retour">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
      </button>
      <h1 className="flex-1 text-lg font-semibold text-white">{titre}</h1>
      {droite}
    </div>
  )
}

export function Puce({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={actif} className={`min-h-11 rounded-full px-4 text-sm font-medium ${actif ? 'bg-cyan-500 text-slate-950' : 'border border-slate-600 text-slate-200'}`}>
      {children}
    </button>
  )
}

/** Calques à afficher pour montrer une structure dans un quiz 3D. */
export function calquesPour(s: Structure): EtatCalques {
  const c = calquesParDefaut()
  for (const k of Object.keys(c) as (keyof EtatCalques)[]) c[k] = { visible: false, opacite: 1 }
  const on = (k: keyof EtatCalques, o = 1) => (c[k] = { visible: true, opacite: o })
  switch (s.systeme) {
    case 'muscles_superficiels': on('muscles_superficiels'); on('muscles_profonds'); on('squelette'); break
    case 'muscles_profonds': on('muscles_profonds'); on('squelette'); break
    case 'squelette': on('squelette'); break
    case 'articulations': on('articulations'); on('squelette'); break
    default: on(s.systeme); on('squelette', 0.25)
  }
  return c
}

/** Courte explication tirée de la fiche. */
export function resume(s: Structure): string {
  switch (s.type) {
    case 'muscle': return `Origine : ${s.origine} Insertion : ${s.insertion} Action : ${s.action}`
    case 'os': return `Os ${s.typeOs}. Articulations : ${s.articulations.join(', ')}.`
    case 'articulation': return `${s.typeArticulation}. Mouvements : ${s.mouvements.join(' ; ')}.`
    case 'organe': return s.role
  }
}
