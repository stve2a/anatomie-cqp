import { useMemo, useState } from 'react'
import { useProgression } from '../lib/progression'
import type { Theme } from '../data/types'
import { Bouton, EnTete } from './commun'
import { THEMES_EXAMEN } from './QCM'
import cartesJson from '../data/cartes-examen.json'

interface Carte { id: string; theme: Theme; recto: string; verso: string }
const CARTES = cartesJson as Carte[]
const nomTheme = (t: Theme) => THEMES_EXAMEN.find((x) => x.id === t)?.nom ?? t

/** Cartes mémoire « chiffres et repères » des matières hors anatomie, avec répétition espacée. */
export default function CartesExamen({ onRetour }: { onRetour: () => void }) {
  const { cartes, noterCarte, enregistrer } = useProgression()
  const [file, setFile] = useState<Carte[] | null>(null)
  const [retournee, setRetournee] = useState(false)
  const [faites, setFaites] = useState(0)
  const stats = useMemo(() => {
    const now = Date.now()
    return {
      dues: CARTES.filter((c) => cartes[c.id] && cartes[c.id].echeance <= now).sort((a, b) => cartes[a.id].echeance - cartes[b.id].echeance),
      nouvelles: CARTES.filter((c) => !cartes[c.id]),
    }
  }, [cartes])

  if (!file) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre="Cartes : chiffres et repères" onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 overflow-y-auto p-5">
          <p className="text-slate-300">Les chiffres et repères à connaître par cœur : calories, numéros d'urgence, BPM, fréquence cardiaque, réglementation… Les cartes ratées reviennent plus souvent.</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-900 p-4"><p className="text-3xl font-bold text-white">{stats.dues.length}</p><p className="text-sm text-slate-400">cartes à revoir</p></div>
            <div className="rounded-2xl bg-slate-900 p-4"><p className="text-3xl font-bold text-white">{stats.nouvelles.length}</p><p className="text-sm text-slate-400">cartes jamais vues</p></div>
          </div>
          <Bouton className="w-full" disabled={!stats.dues.length && !stats.nouvelles.length}
            onClick={() => { setFile([...stats.dues, ...stats.nouvelles.slice(0, 15)]); setFaites(0); setRetournee(false) }}>
            Commencer ({stats.dues.length + Math.min(15, stats.nouvelles.length)} cartes)
          </Bouton>
        </div>
      </div>
    )
  }

  const carte = file[0]
  if (!carte) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre="Cartes : chiffres et repères" onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 p-5">
          <p className="text-2xl font-bold text-white">Séance terminée</p>
          <p className="text-slate-300">{faites} cartes révisées.</p>
          <Bouton className="w-full" onClick={() => setFile(null)}>Retour</Bouton>
        </div>
      </div>
    )
  }

  const noter = (note: 0 | 1 | 2) => {
    noterCarte(carte.id, note)
    enregistrer(carte.theme, carte.id, carte.recto, note > 0)
    setFaites((f) => f + 1)
    setRetournee(false)
    setFile((f) => {
      if (!f) return f
      const reste = f.slice(1)
      if (note === 0) reste.splice(Math.min(3, reste.length), 0, carte)
      return reste
    })
  }

  return (
    <div className="flex h-full flex-col">
      <EnTete titre="Cartes : chiffres et repères" onRetour={onRetour} droite={<span className="pr-2 text-sm text-slate-400">{file.length} restantes</span>} />
      <div className="mx-auto flex w-full max-w-xl min-h-0 flex-1 flex-col p-4">
        <div role="button" tabIndex={0} onClick={() => setRetournee(true)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRetournee(true) } }}
          className="flex min-h-0 flex-1 cursor-pointer flex-col justify-center overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 p-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">{nomTheme(carte.theme)}</p>
          <h2 className="mt-2 text-2xl font-bold text-white">{carte.recto}</h2>
          {retournee
            ? <p className="mt-6 text-xl leading-relaxed text-amber-200">{carte.verso}</p>
            : <p className="mt-6 text-sm text-slate-500">Répondez dans votre tête, puis touchez la carte.</p>}
        </div>
        {retournee && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Bouton variante="secondaire" className="!bg-orange-600 hover:!bg-orange-500" onClick={() => noter(0)}>Raté</Bouton>
            <Bouton variante="secondaire" onClick={() => noter(1)}>Difficile</Bouton>
            <Bouton onClick={() => noter(2)}>Facile</Bouton>
          </div>
        )}
      </div>
    </div>
  )
}
