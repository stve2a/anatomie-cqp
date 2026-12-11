import { useMemo, useState } from 'react'
import Scene from '../atlas/Scene'
import type { DemandeCamera } from '../store/atlas'
import { calquesParDefaut } from '../store/atlas'
import { melanger } from '../lib/anatomie'
import { useProgression } from '../lib/progression'
import { Bouton, EnTete } from './commun'
import data from '../data/exercices.json'

interface Exercice { id: string; nom: string; description: string; principaux: string[]; secondaires: string[]; azimut: number; consigne: string }
const GROUPES = data.groupes as Record<string, { nom: string; muscles: string[] }>
const EXERCICES = data.exercices as Exercice[]
const NB_CHOIX = 8
let idCam = 1000

function choixPour(e: Exercice): string[] {
  const exclus = new Set([...e.principaux, ...e.secondaires])
  const autres = melanger(Object.keys(GROUPES).filter((g) => !exclus.has(g)))
  const unSecondaire = melanger(e.secondaires).slice(0, 1)
  return melanger([...e.principaux, ...unSecondaire, ...autres].slice(0, NB_CHOIX))
}

export default function Exercices({ onRetour }: { onRetour: () => void }) {
  const [ordre, setOrdre] = useState<Exercice[] | null>(null)
  const [i, setI] = useState(0)
  const [choisis, setChoisis] = useState<string[]>([])
  const [valide, setValide] = useState(false)
  const [bons, setBons] = useState(0)
  const enregistrer = useProgression((s) => s.enregistrer)
  const e = ordre?.[i]
  const choix = useMemo(() => (e ? choixPour(e) : []), [e])
  // Après validation, les autres muscles deviennent transparents pour bien voir ceux qui travaillent.
  const calques = useMemo(() => {
    const c = calquesParDefaut()
    if (valide) { c.muscles_superficiels = { visible: true, opacite: 0.15 }; c.muscles_profonds = { visible: true, opacite: 0.15 } }
    return c
  }, [valide])
  const camera = useMemo<DemandeCamera | null>(() => (e ? { id: ++idCam, type: 'global', azimut: e.azimut } : null), [e])
  const surbrillances = useMemo(() => {
    if (!e || !valide) return []
    return [
      ...e.principaux.flatMap((g) => GROUPES[g].muscles.map((cle) => ({ cle, cote: '', couleur: '#22d3ee' }))),
      ...e.secondaires.flatMap((g) => GROUPES[g].muscles.map((cle) => ({ cle, cote: '', couleur: '#f59e0b', opacite: 0.45 }))),
    ]
  }, [e, valide])

  const demarrer = () => { setOrdre(melanger(EXERCICES).slice(0, 10)); setI(0); setChoisis([]); setValide(false); setBons(0) }

  if (!ordre) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre="Quels muscles travaillent ?" onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 overflow-y-auto p-5 text-slate-300">
          <p>Un exercice classique de cours collectif s'affiche : choisissez les <b className="text-white">muscles principaux</b> qui travaillent.</p>
          <p>Après validation, le corps en 3D allume les muscles principaux en <span className="font-semibold text-cyan-300">bleu</span> et les muscles qui aident en <span className="font-semibold text-amber-400">orange</span>.</p>
          <p>C'est une question très fréquente à l'oral du CQP.</p>
          <Bouton className="w-full" onClick={demarrer}>Commencer (10 exercices)</Bouton>
        </div>
      </div>
    )
  }

  if (!e) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre="Résultat" onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 p-5">
          <p className="text-4xl font-bold text-white">{bons} / {ordre.length}</p>
          <p className="text-slate-300">Exercices où vous avez trouvé tous les muscles principaux, sans erreur.</p>
          <Bouton className="w-full" onClick={demarrer}>Recommencer</Bouton>
        </div>
      </div>
    )
  }

  const valider = () => {
    const tous = e.principaux.every((g) => choisis.includes(g))
    const faux = choisis.some((g) => !e.principaux.includes(g) && !e.secondaires.includes(g))
    const ok = tous && !faux
    if (ok) setBons((b) => b + 1)
    enregistrer('muscles', 'ex:' + e.id, 'Muscles de l\'exercice : ' + e.nom, ok)
    setValide(true)
  }
  const etat = (g: string) => {
    if (!valide) return choisis.includes(g) ? 'border-cyan-400 bg-cyan-500/20 text-white' : 'border-slate-600 text-white'
    if (e.principaux.includes(g)) return choisis.includes(g) ? 'border-green-500 bg-green-500/20 text-white' : 'border-green-500 border-dashed text-green-300'
    if (e.secondaires.includes(g)) return 'border-amber-500 bg-amber-500/10 text-amber-200'
    return choisis.includes(g) ? 'border-orange-500 bg-orange-500/20 text-orange-200' : 'border-slate-700 text-slate-500'
  }
  const nomsDe = (l: string[]) => l.map((g) => GROUPES[g].nom).join(', ')

  return (
    <div className="flex h-full flex-col">
      <EnTete titre="Quels muscles travaillent ?" onRetour={onRetour} droite={<span className="pr-2 text-sm text-slate-400">{i + 1} / {ordre.length}</span>} />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="relative h-[38%] shrink-0 md:h-auto md:flex-1">
          <Scene calques={calques} surbrillances={surbrillances} camera={camera} />
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 md:max-w-md">
          <h2 className="text-xl font-bold text-white">{e.nom}</h2>
          <p className="text-[15px] text-slate-300">{e.description}</p>
          <p className="text-sm text-slate-400">Touchez les muscles principaux :</p>
          <div className="flex flex-wrap gap-2">
            {choix.map((g) => (
              <button key={g} type="button" disabled={valide} aria-pressed={choisis.includes(g)}
                onClick={() => setChoisis((c) => (c.includes(g) ? c.filter((x) => x !== g) : [...c, g]))}
                className={`min-h-11 rounded-full border px-4 text-sm font-medium ${etat(g)}`}>
                {GROUPES[g].nom}
              </button>
            ))}
          </div>
          {!valide ? (
            <Bouton className="w-full" disabled={!choisis.length} onClick={valider}>Valider</Bouton>
          ) : (
            <div className="space-y-2 rounded-2xl bg-slate-900 p-4 text-[15px] text-slate-300">
              <p><span className="font-semibold text-cyan-300">Principaux : </span>{nomsDe(e.principaux)}</p>
              {e.secondaires.length > 0 && <p><span className="font-semibold text-amber-400">Aident aussi : </span>{nomsDe(e.secondaires)}</p>}
              <p>{e.consigne}</p>
              <Bouton className="w-full" onClick={() => { setI(i + 1); setChoisis([]); setValide(false) }}>{i + 1 >= ordre.length ? 'Voir le résultat' : 'Exercice suivant'}</Bouton>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
