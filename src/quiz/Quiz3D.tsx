import { useMemo, useState } from 'react'
import Scene, { type Surbrillance } from '../atlas/Scene'
import { structures, melanger, nomDeCle, themeDe, libelleType } from '../lib/anatomie'
import { useProgression } from '../lib/progression'
import type { Structure } from '../data/types'
import type { DemandeCamera } from '../store/atlas'
import { Bouton, EnTete, Puce, calquesPour, resume } from './commun'

type Famille = Structure['type']
const FAMILLES: { id: Famille; nom: string }[] = [
  { id: 'muscle', nom: 'Muscles' },
  { id: 'os', nom: 'Os' },
  { id: 'articulation', nom: 'Articulations' },
  { id: 'organe', nom: 'Organes' },
]
const NB = 10
let idCam = 1000

function choixPour(cible: Structure): Structure[] {
  const memes = structures.filter((s) => s.type === cible.type && s.id !== cible.id && s.modele3d.length)
  const proches = memes.filter((s) => s.regions.some((r) => cible.regions.includes(r)))
  const autres = memes.filter((s) => !proches.includes(s))
  const d = [...melanger(proches).slice(0, 2), ...melanger(autres)].slice(0, 3)
  return melanger([cible, ...d])
}

export default function Quiz3D({ mode, onRetour }: { mode: 'ouest' | 'questce'; onRetour: () => void }) {
  const [familles, setFamilles] = useState<Famille[]>(['muscle', 'os'])
  const [serie, setSerie] = useState<Structure[] | null>(null)
  const [i, setI] = useState(0)
  const [rep, setRep] = useState<{ ok: boolean; touche?: string; choix?: string } | null>(null)
  const [score, setScore] = useState<{ s: Structure; ok: boolean }[]>([])
  const [camera, setCamera] = useState<DemandeCamera | null>(null)
  const enregistrer = useProgression((s) => s.enregistrer)

  const cible = serie?.[i]
  const choix = useMemo(() => (cible && mode === 'questce' ? choixPour(cible) : []), [cible, mode])
  const titre = mode === 'ouest' ? 'Où est-ce ?' : "Qu'est-ce que c'est ?"

  const demarrer = () => {
    const pool = structures.filter((s) => familles.includes(s.type) && s.modele3d.length)
    const sel = melanger(pool).slice(0, NB)
    setSerie(sel)
    setI(0)
    setRep(null)
    setScore([])
    poserCamera(sel[0])
  }
  const poserCamera = (s: Structure) => {
    if (mode === 'questce') setCamera({ id: ++idCam, type: 'structure', cle: s.id, cote: s.bilateral ? 'r' : '', marge: 0.06, orienter: true })
    else setCamera({ id: ++idCam, type: 'global', azimut: 0 })
  }
  const repondre = (ok: boolean, extra: { touche?: string; choix?: string }) => {
    if (!cible || rep) return
    setRep({ ok, ...extra })
    setScore((sc) => [...sc, { s: cible, ok }])
    enregistrer(themeDe(cible), cible.id, cible.nom, ok)
    if (mode === 'ouest') setCamera({ id: ++idCam, type: 'structure', cle: cible.id, cote: '', marge: 0.06, orienter: true })
  }
  const suivant = () => {
    if (!serie) return
    if (i + 1 >= serie.length) { setI(serie.length); return }
    setI(i + 1)
    setRep(null)
    poserCamera(serie[i + 1])
  }

  if (!serie) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre={titre} onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-5 p-5">
          <p className="text-slate-300">
            {mode === 'ouest'
              ? "L'application vous donne un nom : touchez la bonne structure sur le modèle 3D. Faites pivoter le corps si besoin."
              : 'Une structure s\'illumine : choisissez son nom parmi 4 propositions.'}
          </p>
          <div>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">Sur quoi ?</h2>
            <div className="flex flex-wrap gap-2">
              {FAMILLES.map((f) => (
                <Puce key={f.id} actif={familles.includes(f.id)} onClick={() => setFamilles((x) => (x.includes(f.id) ? x.filter((y) => y !== f.id) : [...x, f.id]))}>
                  {f.nom}
                </Puce>
              ))}
            </div>
          </div>
          <Bouton onClick={demarrer} disabled={!familles.length} className="w-full">Commencer ({NB} questions)</Bouton>
        </div>
      </div>
    )
  }

  if (!cible) {
    const bons = score.filter((x) => x.ok).length
    return (
      <div className="flex h-full flex-col">
        <EnTete titre={titre} onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 overflow-y-auto p-5">
          <p className="text-4xl font-bold text-white">{bons} / {score.length}</p>
          <p className="text-slate-300">{bons === score.length ? 'Parfait !' : 'À retravailler :'}</p>
          <ul className="space-y-2">
            {score.filter((x) => !x.ok).map((x) => (
              <li key={x.s.id} className="rounded-2xl bg-slate-900 p-3">
                <p className="font-semibold text-white">{x.s.nom}</p>
                <p className="text-sm text-slate-400">{resume(x.s)}</p>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Bouton onClick={demarrer} className="flex-1">Recommencer</Bouton>
            <Bouton variante="secondaire" onClick={() => setSerie(null)}>Réglages</Bouton>
          </div>
        </div>
      </div>
    )
  }

  const surbrillances: Surbrillance[] = []
  if (mode === 'questce') surbrillances.push({ cle: cible.id, cote: cible.bilateral ? 'r' : '', couleur: rep ? (rep.ok ? '#22c55e' : '#22c55e') : '#22d3ee' })
  if (mode === 'ouest' && rep) {
    surbrillances.push({ cle: cible.id, cote: '', couleur: '#22c55e' })
    if (!rep.ok && rep.touche) surbrillances.push({ cle: rep.touche.split('|')[0], cote: rep.touche.split('|')[1], couleur: '#f97316' })
  }

  return (
    <div className="flex h-full flex-col">
      <EnTete titre={titre} onRetour={onRetour} droite={<span className="pr-2 text-sm text-slate-400">{i + 1} / {serie.length}</span>} />
      <div className="relative min-h-0 flex-1 bg-[radial-gradient(ellipse_at_center,_#1e293b_0%,_#020617_75%)]">
        <Scene
          calques={calquesPour(cible)}
          surbrillances={surbrillances}
          camera={camera}
          onToucher={mode === 'ouest' && !rep ? (t) => t && repondre(t.cle === cible.id, { touche: t.cle + '|' + t.cote }) : undefined}
        />
        {mode === 'ouest' && !rep && (
          <div className="pointer-events-none absolute inset-x-0 top-0 p-3">
            <div className="mx-auto max-w-md rounded-2xl bg-slate-900/90 px-4 py-3 text-center shadow-lg backdrop-blur">
              <p className="text-xs uppercase tracking-wide text-slate-400">Touchez · {libelleType[cible.type]}</p>
              <p className="text-xl font-bold text-white">{cible.nom}</p>
            </div>
          </div>
        )}
      </div>
      <div className="max-h-[48%] overflow-y-auto border-t border-slate-800 bg-slate-950 p-4">
        <div className="mx-auto max-w-xl space-y-3">
          {mode === 'questce' && !rep && (
            <div className="grid gap-2 sm:grid-cols-2">
              {choix.map((c) => (
                <Bouton key={c.id} variante="neutre" className="text-left" onClick={() => repondre(c.id === cible.id, { choix: c.id })}>{c.nom}</Bouton>
              ))}
            </div>
          )}
          {mode === 'ouest' && !rep && <p className="text-center text-sm text-slate-400">Touchez la structure sur le modèle. Glissez pour tourner, pincez pour zoomer.</p>}
          {rep && (
            <>
              <p className={`text-lg font-bold ${rep.ok ? 'text-green-400' : 'text-orange-400'}`}>
                {rep.ok ? 'Bonne réponse !' : `Raté. La bonne réponse : ${cible.nom}`}
              </p>
              {!rep.ok && rep.touche && <p className="text-sm text-slate-300">Vous avez touché : {nomDeCle(rep.touche.split('|')[0]).nom} (en orange).</p>}
              {!rep.ok && rep.choix && <p className="text-sm text-slate-300">Vous avez répondu : {nomDeCle(rep.choix).nom}.</p>}
              <p className="text-[15px] leading-relaxed text-slate-300">{resume(cible)}</p>
              <Bouton onClick={suivant} className="w-full">{i + 1 >= serie.length ? 'Voir le résultat' : 'Question suivante'}</Bouton>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
