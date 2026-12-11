import { useMemo, useState } from 'react'
import qcmJson from '../data/quiz-cqp.json'
import examenJson from '../data/examen.json'
import type { QuestionQCM, Theme } from '../data/types'
import { muscles, melanger } from '../lib/anatomie'
import { useProgression } from '../lib/progression'
import { Bouton, EnTete, Puce } from './commun'

export const THEMES_EXAMEN: { id: Theme | 'tous'; nom: string }[] = [
  { id: 'tous', nom: 'Tout' },
  { id: 'physiologie', nom: 'Physiologie' },
  { id: 'nutrition', nom: 'Nutrition' },
  { id: 'securite', nom: 'Sécurité et secours' },
  { id: 'reglementation', nom: 'Réglementation' },
  { id: 'pedagogie', nom: 'Animation et musique' },
  { id: 'entrainement', nom: 'Entraînement et publics' },
  { id: 'metier', nom: 'Accueil, vente, métier' },
]
export const banqueExamen = examenJson as QuestionQCM[]
export const banqueAnatomie = qcmJson as QuestionQCM[]

const THEMES: { id: Theme | 'tous'; nom: string }[] = [
  { id: 'tous', nom: 'Tout' },
  { id: 'muscles', nom: 'Muscles' },
  { id: 'os', nom: 'Os' },
  { id: 'articulations', nom: 'Articulations et mouvements' },
  { id: 'physiologie', nom: 'Physiologie' },
]
const NB = 10

/** Questions générées automatiquement à partir des fiches muscles. */
export function questionsMuscles(): QuestionQCM[] {
  const qs: QuestionQCM[] = []
  for (const m of muscles) {
    const autres = muscles.filter((x) => x.id !== m.id && !x.regions.some((r) => m.regions.includes(r)))
    const d = melanger(autres).slice(0, 3).map((x) => x.nom)
    const ch1 = melanger([m.nom, ...d])
    qs.push({
      id: 'gen-ins-' + m.id, theme: 'muscles', sujet: 'Origines et insertions',
      question: `Quel muscle a pour insertion (terminaison) : « ${m.insertion} »`,
      choix: ch1, reponse: ch1.indexOf(m.nom),
      explication: `${m.nom}. Origine : ${m.origine} Action : ${m.action}`,
    })
    const d2 = melanger(autres).slice(0, 3).map((x) => x.nom)
    const ch2 = melanger([m.nom, ...d2])
    qs.push({
      id: 'gen-ori-' + m.id, theme: 'muscles', sujet: 'Origines et insertions',
      question: `Quel muscle a pour origine : « ${m.origine} »`,
      choix: ch2, reponse: ch2.indexOf(m.nom),
      explication: `${m.nom}. Insertion : ${m.insertion} Action : ${m.action}`,
    })
    const d3 = melanger(autres).slice(0, 3).map((x) => x.nom)
    const ch3 = melanger([m.nom, ...d3])
    qs.push({
      id: 'gen-act-' + m.id, theme: 'muscles', sujet: 'Actions musculaires',
      question: `Quel muscle a cette action : « ${m.action.split('. ')[0].replace(/\.$/, '')} » ?`,
      choix: ch3, reponse: ch3.indexOf(m.nom),
      explication: `${m.nom} : ${m.action}`,
    })
  }
  return qs
}

/** Mélange l'ordre des réponses d'une question. */
export function melangerChoix(q: QuestionQCM): QuestionQCM {
  const ordre = melanger(q.choix.map((_, k) => k))
  return { ...q, choix: ordre.map((k) => q.choix[k]), reponse: ordre.indexOf(q.reponse) }
}

export default function QCM({ onRetour, examen = false }: { onRetour: () => void; examen?: boolean }) {
  const titre = examen ? 'Entraînement par matière' : 'QCM du CQP'
  const themes = examen ? THEMES_EXAMEN : THEMES
  const [theme, setTheme] = useState<Theme | 'tous'>('tous')
  const [avecGeneres, setAvecGeneres] = useState(true)
  const [serie, setSerie] = useState<QuestionQCM[] | null>(null)
  const [i, setI] = useState(0)
  const [choisi, setChoisi] = useState<number | null>(null)
  const [bons, setBons] = useState(0)
  const { reponses, enregistrer } = useProgression()

  const banque = useMemo(() => examen ? [...banqueExamen, ...banqueAnatomie.filter((q) => q.theme === 'physiologie')] : [...banqueAnatomie, ...(avecGeneres ? questionsMuscles() : [])], [avecGeneres, examen])

  const demarrer = () => {
    const pool = banque.filter((q) => theme === 'tous' || q.theme === theme)
    // Les questions déjà ratées reviennent plus souvent.
    const erreurs = new Map<string, number>()
    for (const r of reponses) if (!r.ok) erreurs.set(r.item, (erreurs.get(r.item) ?? 0) + 1)
    const pondere = pool.map((q) => ({ q, p: Math.random() * (1 + 2 * (erreurs.get('qcm:' + q.id) ?? 0)) }))
    const sel = pondere.sort((a, b) => b.p - a.p).slice(0, NB).map(({ q }) => melangerChoix(q))
    setSerie(sel)
    setI(0)
    setChoisi(null)
    setBons(0)
  }

  if (!serie) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre={titre} onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-5 overflow-y-auto p-5">
          <p className="text-slate-300">{examen ? 'Toutes les matières du CQP en dehors de l\'anatomie : physiologie, nutrition, secours, réglementation, animation, entraînement, accueil et vente.' : 'Plans et axes, types de contraction, mouvements articulaires, origines et insertions, système cardio-respiratoire, filières énergétiques.'}</p>
          <div className="flex flex-wrap gap-2">
            {themes.map((t) => <Puce key={t.id} actif={theme === t.id} onClick={() => setTheme(t.id)}>{t.nom}</Puce>)}
          </div>
          {!examen && <label className="flex items-center gap-3 text-slate-200">
            <input type="checkbox" checked={avecGeneres} onChange={(e) => setAvecGeneres(e.target.checked)} className="h-5 w-5 accent-cyan-400" />
            Inclure les questions automatiques sur les origines, insertions et actions des muscles
          </label>}
          <Bouton onClick={demarrer} className="w-full">Commencer ({NB} questions)</Bouton>
        </div>
      </div>
    )
  }

  const q = serie[i]
  if (!q) {
    return (
      <div className="flex h-full flex-col">
        <EnTete titre={titre} onRetour={onRetour} />
        <div className="mx-auto w-full max-w-xl space-y-4 p-5">
          <p className="text-4xl font-bold text-white">{bons} / {serie.length}</p>
          <p className="text-slate-300">{bons >= serie.length * 0.8 ? 'Très bien !' : 'Les questions ratées reviendront plus souvent.'}</p>
          <div className="flex gap-2">
            <Bouton onClick={demarrer} className="flex-1">Nouvelle série</Bouton>
            <Bouton variante="secondaire" onClick={() => setSerie(null)}>Thèmes</Bouton>
          </div>
        </div>
      </div>
    )
  }

  const repondre = (k: number) => {
    if (choisi !== null) return
    setChoisi(k)
    const ok = k === q.reponse
    if (ok) setBons((b) => b + 1)
    enregistrer(q.theme, 'qcm:' + q.id, q.sujet + ' : ' + q.question.slice(0, 80), ok)
  }

  return (
    <div className="flex h-full flex-col">
      <EnTete titre={titre} onRetour={onRetour} droite={<span className="pr-2 text-sm text-slate-400">{i + 1} / {serie.length}</span>} />
      <div className="mx-auto w-full max-w-xl flex-1 space-y-4 overflow-y-auto p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">{q.sujet}</p>
        <h2 className="text-xl font-bold leading-snug text-white">{q.question}</h2>
        <div className="space-y-2">
          {q.choix.map((c, k) => {
            const etat = choisi === null ? '' : k === q.reponse ? 'border-green-500 bg-green-500/15' : k === choisi ? 'border-orange-500 bg-orange-500/15' : 'opacity-60'
            return (
              <button key={k} type="button" onClick={() => repondre(k)} className={`block min-h-12 w-full rounded-2xl border border-slate-600 px-4 py-3 text-left text-[15px] text-white ${etat}`}>
                {c}
              </button>
            )
          })}
        </div>
        {choisi !== null && (
          <div className="space-y-3 rounded-2xl bg-slate-900 p-4">
            <p className={`font-bold ${choisi === q.reponse ? 'text-green-400' : 'text-orange-400'}`}>{choisi === q.reponse ? 'Bonne réponse !' : 'Raté.'}</p>
            <p className="text-[15px] leading-relaxed text-slate-300">{q.explication}</p>
            <Bouton onClick={() => { setI(i + 1); setChoisi(null) }} className="w-full">{i + 1 >= serie.length ? 'Voir le résultat' : 'Question suivante'}</Bouton>
          </div>
        )}
      </div>
    </div>
  )
}
