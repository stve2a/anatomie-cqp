import { useState } from 'react'
import Quiz3D from '../quiz/Quiz3D'
import QCM from '../quiz/QCM'
import Exercices from '../quiz/Exercices'
import Flashcards, { cartesDues } from '../quiz/Flashcards'
import { useProgression } from '../lib/progression'

type Mode = 'menu' | 'ouest' | 'questce' | 'exercices' | 'qcm' | 'flash'

const MODES: { id: Exclude<Mode, 'menu'>; titre: string; texte: string; couleur: string }[] = [
  { id: 'ouest', titre: 'Où est-ce ?', texte: 'On vous donne un nom, vous touchez la structure sur le modèle 3D.', couleur: 'from-cyan-500/30' },
  { id: 'questce', titre: "Qu'est-ce que c'est ?", texte: 'Une structure s\'illumine, choisissez son nom parmi 4.', couleur: 'from-emerald-500/30' },
  { id: 'exercices', titre: 'Quels muscles travaillent ?', texte: 'Un exercice de cours collectif, trouvez ses muscles : le corps 3D les allume.', couleur: 'from-violet-500/30' },
  { id: 'qcm', titre: 'QCM du CQP', texte: 'Plans et axes, contractions, mouvements, cardio-respiratoire, filières énergétiques.', couleur: 'from-amber-500/30' },
  { id: 'flash', titre: 'Flashcards', texte: 'Répétition espacée : les cartes ratées reviennent plus souvent.', couleur: 'from-rose-500/30' },
]

export default function Revision() {
  const [mode, setMode] = useState<Mode>('menu')
  const cartes = useProgression((s) => s.cartes)
  const retour = () => setMode('menu')
  if (mode === 'ouest' || mode === 'questce') return <Quiz3D key={mode} mode={mode} onRetour={retour} />
  if (mode === 'exercices') return <Exercices onRetour={retour} />
  if (mode === 'qcm') return <QCM onRetour={retour} />
  if (mode === 'flash') return <Flashcards onRetour={retour} />
  const dues = cartesDues(cartes)
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-4 p-5">
        <h1 className="text-2xl font-bold text-white">Révision</h1>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODES.map((m) => (
            <button key={m.id} type="button" onClick={() => setMode(m.id)} className={`rounded-3xl border border-slate-800 bg-gradient-to-br ${m.couleur} to-slate-900 p-5 text-left transition hover:border-slate-600`}>
              <p className="text-xl font-bold text-white">{m.titre}</p>
              <p className="mt-1 text-slate-300">{m.texte}</p>
              {m.id === 'flash' && dues > 0 && <p className="mt-3 inline-block rounded-full bg-rose-500 px-3 py-1 text-sm font-semibold text-white">{dues} à revoir aujourd'hui</p>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
