import { useMemo, useState } from 'react'
import { structures, themeDe } from '../lib/anatomie'
import { useProgression } from '../lib/progression'
import type { Structure } from '../data/types'
import { CorpsFiche } from '../components/Fiche'
import { Bouton, EnTete, Puce } from './commun'

const QUESTION: Record<Structure['type'], string> = {
  muscle: 'Origine, insertion, action ?',
  os: "Type d'os et articulations ?",
  articulation: 'Type et mouvements possibles ?',
  organe: "Rôle et lien avec l'effort ?",
}
const FAMILLES: { id: Structure['type']; nom: string }[] = [
  { id: 'muscle', nom: 'Muscles' },
  { id: 'os', nom: 'Os' },
  { id: 'articulation', nom: 'Articulations' },
  { id: 'organe', nom: 'Organes' },
]
const NOUVELLES_PAR_SESSION = 15

export function cartesDues(cartes: Record<string, { echeance: number }>) {
  const now = Date.now()
  return structures.filter((s) => cartes['fc:' + s.id] && cartes['fc:' + s.id].echeance <= now).length
}

export default function Flashcards({ onRetour }: { onRetour: () => void }) {
  const { cartes, noterCarte, enregistrer } = useProgression()
  const [familles, setFamilles] = useState<Structure['type'][]>(['muscle', 'os', 'articulation', 'organe'])
  const [file, setFile] = useState<Structure[] | null>(null)
  const [retournee, setRetournee] = useState(false)
  const [faites, setFaites] = useState(0)

  const stats = useMemo(() => {
    const now = Date.now()
    const pool = structures.filter((s) => familles.includes(s.type))
    return {
      dues: pool.filter((s) => cartes['fc:' + s.id] && cartes['fc:' + s.id].echeance <= now),
      nouvelles: pool.filter((s) => !cartes['fc:' + s.id]),
    }
  }, [cartes, familles])

  const demarrer = () => {
    const dues = [...stats.dues].sort((a, b) => cartes['fc:' + a.id].echeance - cartes['fc:' + b.id].echeance)
    setFile([...dues, ...stats.nouvelles.slice(0, NOUVELLES_PAR_SESSION)])
    setRetournee(false)
    setFaites(0)
  }

  if (!file) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre="Flashcards" onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-5 overflow-y-auto p-5">
          <p className="text-slate-300">
            Répétition espacée : une carte que vous ratez revient dans la même séance, puis le lendemain. Une carte facile revient dans 1, 3, puis 7 jours et plus.
          </p>
          <div className="flex flex-wrap gap-2">
            {FAMILLES.map((f) => (
              <Puce key={f.id} actif={familles.includes(f.id)} onClick={() => setFamilles((x) => (x.includes(f.id) ? x.filter((y) => y !== f.id) : [...x, f.id]))}>{f.nom}</Puce>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-900 p-4"><p className="text-3xl font-bold text-white">{stats.dues.length}</p><p className="text-sm text-slate-400">cartes à revoir</p></div>
            <div className="rounded-2xl bg-slate-900 p-4"><p className="text-3xl font-bold text-white">{stats.nouvelles.length}</p><p className="text-sm text-slate-400">cartes jamais vues</p></div>
          </div>
          <Bouton onClick={demarrer} disabled={!stats.dues.length && !stats.nouvelles.length} className="w-full">
            Commencer ({stats.dues.length + Math.min(NOUVELLES_PAR_SESSION, stats.nouvelles.length)} cartes)
          </Bouton>
        </div>
      </div>
    )
  }

  const carte = file[0]
  if (!carte) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre="Flashcards" onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 p-5">
          <p className="text-2xl font-bold text-white">Séance terminée</p>
          <p className="text-slate-300">{faites} cartes révisées. Revenez demain pour les prochaines révisions.</p>
          <Bouton onClick={() => setFile(null)} className="w-full">Retour</Bouton>
        </div>
      </div>
    )
  }

  const noter = (note: 0 | 1 | 2) => {
    noterCarte('fc:' + carte.id, note)
    enregistrer(themeDe(carte), carte.id, carte.nom, note > 0)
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
      <EnTete titre="Flashcards" onRetour={onRetour} droite={<span className="pr-2 text-sm text-slate-400">{file.length} restantes</span>} />
      <div className="mx-auto flex w-full max-w-xl min-h-0 flex-1 flex-col p-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setRetournee(true)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRetournee(true) } }}
          className="scrollbar-thin cursor-pointer min-h-0 flex-1 overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 p-5 text-left"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">{FAMILLES.find((f) => f.id === carte.type)?.nom}</p>
          <h2 className="mt-1 text-2xl font-bold text-white">{carte.nom}</h2>
          <p className="text-sm italic text-slate-400">{carte.latin}</p>
          {!retournee ? (
            <div className="mt-10 text-center">
              <p className="text-lg text-slate-200">{QUESTION[carte.type]}</p>
              <p className="mt-6 text-sm text-slate-500">Réfléchissez, puis touchez la carte pour voir la réponse.</p>
            </div>
          ) : (
            <CorpsFiche cle={carte.id} />
          )}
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
