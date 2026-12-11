import { useEffect, useMemo, useState } from 'react'
import type { QuestionQCM, Theme } from '../data/types'
import { melanger } from '../lib/anatomie'
import { useProgression } from '../lib/progression'
import { Bouton, EnTete } from './commun'
import { banqueAnatomie, banqueExamen, melangerChoix, questionsMuscles } from './QCM'

type Domaine = 'anatomie' | 'physiologie' | 'nutrition'
const DOMAINES: { id: Domaine; nom: string }[] = [
  { id: 'anatomie', nom: 'Anatomie' },
  { id: 'physiologie', nom: 'Physiologie' },
  { id: 'nutrition', nom: 'Nutrition' },
]
const PAR_DOMAINE = 20
const SEUIL = 15
const DUREE = 60 * 60

interface QE extends QuestionQCM { domaine: Domaine }

function tirage(): QE[] {
  const anat = banqueAnatomie.filter((q) => q.theme !== 'physiologie')
  const sources: Record<Domaine, QuestionQCM[]> = {
    anatomie: [...melanger(anat).slice(0, 14), ...melanger(questionsMuscles()).slice(0, 6)],
    physiologie: [...banqueExamen, ...banqueAnatomie].filter((q) => q.theme === 'physiologie'),
    nutrition: banqueExamen.filter((q) => q.theme === 'nutrition'),
  }
  return DOMAINES.flatMap((d) => melanger(sources[d.id]).slice(0, PAR_DOMAINE).map((q) => ({ ...melangerChoix(q), domaine: d.id })))
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function ExamenBlanc({ onRetour }: { onRetour: () => void }) {
  const [serie, setSerie] = useState<QE[] | null>(null)
  const [rep, setRep] = useState<(number | null)[]>([])
  const [i, setI] = useState(0)
  const [fini, setFini] = useState(false)
  const [reste, setReste] = useState(DUREE)
  const enregistrer = useProgression((s) => s.enregistrer)

  useEffect(() => {
    if (!serie || fini) return
    const t = setInterval(() => setReste((r) => r - 1), 1000)
    return () => clearInterval(t)
  }, [serie, fini])

  const terminer = () => {
    if (!serie || fini) return
    serie.forEach((q, k) => enregistrer(q.theme as Theme, 'qcm:' + q.id, q.sujet + ' : ' + q.question.slice(0, 80), rep[k] === q.reponse))
    setFini(true)
  }
  useEffect(() => { if (reste <= 0) terminer() }) // temps écoulé

  const scores = useMemo(() => DOMAINES.map((d) => ({
    ...d, bons: serie ? serie.filter((q, k) => q.domaine === d.id && rep[k] === q.reponse).length : 0,
  })), [serie, rep])

  if (!serie) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre="Examen blanc QCM" onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 overflow-y-auto p-5 text-slate-300">
          <p>Comme le QCM du CQP : <b className="text-white">60 questions</b> (20 en anatomie, 20 en physiologie, 20 en nutrition), en <b className="text-white">60 minutes</b>.</p>
          <p>Pour réussir, il faut au moins <b className="text-white">15 bonnes réponses sur 20 dans chaque domaine</b>.</p>
          <p>Pas de correction pendant l'épreuve : vous voyez vos résultats et les explications à la fin.</p>
          <Bouton className="w-full" onClick={() => { setSerie(tirage()); setRep(Array(DOMAINES.length * PAR_DOMAINE).fill(null)); setI(0); setFini(false); setReste(DUREE) }}>Commencer l'examen</Bouton>
        </div>
      </div>
    )
  }

  if (fini) {
    const reussi = scores.every((s) => s.bons >= SEUIL)
    const erreurs = serie.map((q, k) => ({ q, k })).filter(({ q, k }) => rep[k] !== q.reponse)
    return (
      <div className="flex h-full flex-col">
        <EnTete titre="Résultat" onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 overflow-y-auto p-5">
          <p className={`text-2xl font-bold ${reussi ? 'text-green-400' : 'text-orange-400'}`}>{reussi ? 'Examen réussi !' : 'Pas encore validé'}</p>
          <div className="space-y-2">
            {scores.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3">
                <span className="text-white">{s.nom}</span>
                <span className={`font-bold ${s.bons >= SEUIL ? 'text-green-400' : 'text-orange-400'}`}>{s.bons} / {PAR_DOMAINE}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Bouton className="flex-1" onClick={() => setSerie(null)}>Nouvel examen</Bouton>
          </div>
          {erreurs.length > 0 && <h2 className="pt-2 text-lg font-semibold text-white">Vos erreurs ({erreurs.length})</h2>}
          {erreurs.map(({ q, k }) => (
            <div key={q.id} className="space-y-1 rounded-2xl border border-slate-800 p-4">
              <p className="text-xs font-semibold uppercase text-cyan-300">{q.sujet}</p>
              <p className="font-semibold text-white">{q.question}</p>
              {rep[k] !== null && <p className="text-orange-400">Votre réponse : {q.choix[rep[k]!]}</p>}
              <p className="text-green-400">Bonne réponse : {q.choix[q.reponse]}</p>
              <p className="text-sm text-slate-300">{q.explication}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const q = serie[i]
  const repondues = rep.filter((r) => r !== null).length
  return (
    <div className="flex h-full flex-col">
      <EnTete titre="Examen blanc" onRetour={onRetour} droite={<span className={`pr-2 font-mono text-sm ${reste < 300 ? 'text-orange-400' : 'text-slate-400'}`}>⏱ {mmss(Math.max(0, reste))}</span>} />
      <div className="mx-auto w-full max-w-xl flex-1 space-y-4 overflow-y-auto p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">Question {i + 1} / {serie.length} · {DOMAINES.find((d) => d.id === q.domaine)!.nom}</p>
        <h2 className="text-xl font-bold leading-snug text-white">{q.question}</h2>
        <div className="space-y-2">
          {q.choix.map((c, k) => (
            <button key={k} type="button" onClick={() => setRep((r) => r.map((x, j) => (j === i ? k : x)))}
              className={`block min-h-12 w-full rounded-2xl border px-4 py-3 text-left text-[15px] text-white ${rep[i] === k ? 'border-cyan-400 bg-cyan-500/20' : 'border-slate-600'}`}>
              {c}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Bouton variante="secondaire" disabled={i === 0} onClick={() => setI(i - 1)}>Précédente</Bouton>
          {i + 1 < serie.length
            ? <Bouton className="flex-1" onClick={() => setI(i + 1)}>Suivante</Bouton>
            : <Bouton className="flex-1" onClick={terminer}>Terminer et corriger</Bouton>}
        </div>
        <p className="text-center text-sm text-slate-400">{repondues} / {serie.length} réponses données</p>
        {i + 1 < serie.length && <button type="button" onClick={terminer} className="mx-auto block text-sm text-slate-400 underline">Terminer maintenant</button>}
      </div>
    </div>
  )
}
