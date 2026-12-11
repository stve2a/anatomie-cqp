import ObjectifExamen from '../components/ObjectifExamen'
import { useMemo, useState } from 'react'
import { useProgression, serieDeJours, jourLocal } from '../lib/progression'
import { structuresParId } from '../lib/anatomie'
import { useAtlas } from '../store/atlas'
import { devoilerStructure } from './Atlas'
import type { Theme } from '../data/types'

const THEMES: { id: Theme; nom: string; couleur: string }[] = [
  { id: 'os', nom: 'Os', couleur: '#efe9dc' },
  { id: 'muscles', nom: 'Muscles', couleur: '#e0473a' },
  { id: 'articulations', nom: 'Articulations et mouvements', couleur: '#7fb3d5' },
  { id: 'physiologie', nom: 'Physiologie', couleur: '#f0b44c' },
  { id: 'nutrition', nom: 'Nutrition', couleur: '#7ccf6b' },
  { id: 'securite', nom: 'Sécurité et secours', couleur: '#f87171' },
  { id: 'reglementation', nom: 'Réglementation', couleur: '#a78bfa' },
  { id: 'pedagogie', nom: 'Animation et musique', couleur: '#f472b6' },
  { id: 'entrainement', nom: 'Entraînement et publics', couleur: '#38bdf8' },
  { id: 'metier', nom: 'Accueil, vente, métier', couleur: '#fbbf24' },
]

export default function Progression() {
  const { reponses, jours, cartes, reinitialiser } = useProgression()
  const [confirmer, setConfirmer] = useState(false)
  const serie = serieDeJours(jours)

  const parTheme = useMemo(() => THEMES.map((t) => {
    const r = reponses.filter((x) => x.theme === t.id)
    const recentes = r.slice(-60)
    const ok = recentes.filter((x) => x.ok).length
    return { ...t, total: r.length, pct: recentes.length ? Math.round((100 * ok) / recentes.length) : null }
  }), [reponses])

  const faibles = useMemo(() => {
    const m = new Map<string, { libelle: string; theme: Theme; ok: number; ko: number }>()
    for (const r of reponses) {
      const e = m.get(r.item) ?? { libelle: r.libelle, theme: r.theme, ok: 0, ko: 0 }
      if (r.ok) e.ok++
      else e.ko++
      m.set(r.item, e)
    }
    return [...m.entries()]
      .filter(([, e]) => e.ko > 0 && e.ko / (e.ok + e.ko) >= 0.4)
      .sort((a, b) => b[1].ko - a[1].ko || a[1].ok - b[1].ok)
      .slice(0, 15)
  }, [reponses])

  const calendrier = useMemo(() => {
    const set = new Set(jours)
    const d = new Date()
    d.setDate(d.getDate() - 27)
    return Array.from({ length: 28 }, () => {
      const j = jourLocal(d)
      const actif = set.has(j)
      const label = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
      d.setDate(d.getDate() + 1)
      return { j, actif, label }
    })
  }, [jours])

  const voir = (id: string) => {
    const s = structuresParId.get(id)
    if (!s) return
    const st = useAtlas.getState()
    st.toutAfficher()
    devoilerStructure(id)
    const cote = s.bilateral ? 'r' : ''
    st.selectionner({ cle: id, cote })
    st.demanderCamera({ type: 'structure', cle: id, cote, orienter: true })
    location.hash = 'atlas'
  }

  const nbCartes = Object.keys(cartes).length
  const dues = Object.values(cartes).filter((c) => c.echeance <= Date.now()).length

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 p-5">
        <h1 className="text-2xl font-bold text-white">Progression</h1>
        <ObjectifExamen />
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-slate-900 p-4">
            <p className="text-3xl font-bold text-white">{serie}</p>
            <p className="text-sm text-slate-400">{serie > 1 ? 'jours de suite' : 'jour de suite'}</p>
          </div>
          <div className="rounded-2xl bg-slate-900 p-4">
            <p className="text-3xl font-bold text-white">{reponses.length}</p>
            <p className="text-sm text-slate-400">réponses</p>
          </div>
          <div className="rounded-2xl bg-slate-900 p-4">
            <p className="text-3xl font-bold text-white">{dues}<span className="text-lg text-slate-500"> / {nbCartes}</span></p>
            <p className="text-sm text-slate-400">cartes à revoir</p>
          </div>
        </div>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-white">Les 4 dernières semaines</h2>
          <div className="grid grid-cols-7 gap-1.5">
            {calendrier.map((c) => (
              <div key={c.j} title={c.label} className={`aspect-square rounded-md ${c.actif ? 'bg-cyan-400' : 'bg-slate-800'}`} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-1 text-lg font-semibold text-white">Score par thème</h2>
          <p className="mb-3 text-sm text-slate-400">Pourcentage de bonnes réponses sur les 60 dernières questions de chaque thème.</p>
          <ul className="space-y-3">
            {parTheme.map((t) => (
              <li key={t.id}>
                <div className="flex justify-between text-[15px]">
                  <span className="text-white">{t.nom}</span>
                  <span className="text-slate-300">{t.pct === null ? 'pas encore de réponse' : `${t.pct} % · ${t.total} rép.`}</span>
                </div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full" style={{ width: `${t.pct ?? 0}%`, background: t.couleur }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-1 text-lg font-semibold text-white">Points faibles à retravailler</h2>
          {faibles.length === 0 ? (
            <p className="text-slate-400">Rien pour l'instant. Faites quelques quiz : les notions souvent ratées apparaîtront ici.</p>
          ) : (
            <ul className="divide-y divide-slate-800 rounded-2xl bg-slate-900">
              {faibles.map(([item, e]) => (
                <li key={item} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-white">{e.libelle}</p>
                    <p className="text-sm text-slate-400">{e.ko} erreur{e.ko > 1 ? 's' : ''} · {e.ok} réussite{e.ok > 1 ? 's' : ''}</p>
                  </div>
                  {structuresParId.has(item) && (
                    <button type="button" onClick={() => voir(item)} className="min-h-11 shrink-0 rounded-xl bg-slate-800 px-3 text-sm font-semibold text-cyan-300">Voir en 3D</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="pb-6">
          {!confirmer ? (
            <button type="button" onClick={() => setConfirmer(true)} className="text-sm text-slate-500 underline">Effacer ma progression</button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-orange-500/50 p-3">
              <span className="text-sm text-slate-200">Tout effacer définitivement ?</span>
              <button type="button" onClick={() => { reinitialiser(); setConfirmer(false) }} className="min-h-11 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white">Oui, effacer</button>
              <button type="button" onClick={() => setConfirmer(false)} className="min-h-11 rounded-xl bg-slate-800 px-4 text-sm text-white">Annuler</button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
