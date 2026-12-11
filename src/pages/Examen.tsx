import { useState } from 'react'
import QCM, { banqueExamen } from '../quiz/QCM'
import ExamenBlanc from '../quiz/ExamenBlanc'
import { EnTete } from '../quiz/commun'
import oraux from '../data/oraux.json'
import Exercices from '../quiz/Exercices'
import Musique from '../quiz/Musique'
import Seances from '../quiz/Seances'
import CartesExamen from '../quiz/CartesExamen'
import ObjectifExamen from '../components/ObjectifExamen'

type Mode = 'menu' | 'blanc' | 'matieres' | 'exercices' | 'musique' | 'cartes' | 'seances' | 'oraux' | 'infos'

function Oraux({ onRetour }: { onRetour: () => void }) {
  const [ouvert, setOuvert] = useState<number | null>(null)
  return (
    <div className="flex h-full flex-col">
      <EnTete titre="Préparer les oraux" onRetour={onRetour} />
      <div className="mx-auto w-full max-w-xl space-y-3 overflow-y-auto p-5">
        <p className="text-slate-300">Questions souvent posées pendant les entretiens qui suivent le dossier et l'animation. Essayez de répondre à voix haute, puis touchez la question pour voir les points clés.</p>
        {(oraux as { question: string; points: string[] }[]).map((o, k) => (
          <div key={k} className="rounded-2xl border border-slate-800 bg-slate-900">
            <button type="button" onClick={() => setOuvert(ouvert === k ? null : k)} aria-expanded={ouvert === k} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left font-semibold text-white">
              <span className="flex-1">{o.question}</span>
              <span className="text-slate-400">{ouvert === k ? '−' : '+'}</span>
            </button>
            {ouvert === k && (
              <ul className="list-disc space-y-1 px-8 pb-4 text-[15px] text-slate-300">
                {o.points.map((p, j) => <li key={j}>{p}</li>)}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function Infos({ onRetour }: { onRetour: () => void }) {
  const Bloc = ({ titre, children }: { titre: string; children: React.ReactNode }) => (
    <section className="space-y-2 rounded-2xl bg-slate-900 p-4">
      <h2 className="text-lg font-semibold text-white">{titre}</h2>
      <div className="space-y-2 text-[15px] leading-relaxed text-slate-300">{children}</div>
    </section>
  )
  return (
    <div className="flex h-full flex-col">
      <EnTete titre="Comment se passe le CQP" onRetour={onRetour} />
      <div className="mx-auto w-full max-w-xl space-y-3 overflow-y-auto p-5">
        <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
          Les anciens sujets du CQP ne sont pas publiés. Ce résumé vient des guides officiels et des programmes d'organismes de formation. Les modalités changent selon les versions : vérifiez auprès de votre organisme de formation.
        </p>
        <Bloc titre="Avant d'entrer en formation">
          <p>Avoir 18 ans le jour du jury, le PSC1 (premiers secours) et un certificat médical de moins d'un an.</p>
          <p>Tests d'entrée (TEP), option cours collectifs : un cours de 45 minutes en 3 parties de 15 minutes : cardio et coordination (avec ou sans step), renforcement avec barre et poids, souplesse et mobilité. Puis un entretien d'environ 15 minutes sur votre projet.</p>
        </Bloc>
        <Bloc titre="Le QCM des connaissances scientifiques">
          <p>60 questions tirées au hasard : 20 en anatomie, 20 en physiologie, 20 en nutrition. Environ 60 minutes selon les guides (certains organismes indiquent moins).</p>
          <p>Il faut au moins 15 bonnes réponses sur 20 dans chaque domaine.</p>
        </Bloc>
        <Bloc titre="L'option cours collectifs">
          <p>Un dossier écrit présenté à l'oral : la présentation de 6 séances (cardio, renforcement, souplesse).</p>
          <p>Une épreuve pratique : animer environ 45 minutes devant un groupe d'au moins 8 personnes, suivie d'un entretien.</p>
        </Bloc>
        <Bloc titre="Les blocs communs">
          <p>Organisation, information et communication : un écrit réalisé pendant le stage, puis un entretien.</p>
          <p>Parcours professionnel : présentation de votre projet professionnel, puis un entretien.</p>
          <p>Selon les versions, un bloc marketing et vente : dossier et soutenance.</p>
        </Bloc>
        <Bloc titre="Ce que l'on vous demande de maîtriser">
          <p>Anatomie, physiologie, nutrition, sécurité et premiers secours, réglementation (carte professionnelle, Code du sport), animation en musique, méthodologie d'entraînement, publics spécifiques, accueil, communication et vente. Tout cela est dans les questions de cette page.</p>
        </Bloc>
      </div>
    </div>
  )
}

export default function Examen() {
  const [mode, setMode] = useState<Mode>('menu')
  const retour = () => setMode('menu')
  if (mode === 'blanc') return <ExamenBlanc onRetour={retour} />
  if (mode === 'matieres') return <QCM examen onRetour={retour} />
  if (mode === 'exercices') return <Exercices onRetour={retour} />
  if (mode === 'musique') return <Musique onRetour={retour} />
  if (mode === 'cartes') return <CartesExamen onRetour={retour} />
  if (mode === 'seances') return <Seances onRetour={retour} />
  if (mode === 'oraux') return <Oraux onRetour={retour} />
  if (mode === 'infos') return <Infos onRetour={retour} />
  const MODES: { id: Exclude<Mode, 'menu'>; titre: string; texte: string; couleur: string }[] = [
    { id: 'blanc', titre: 'Examen blanc QCM', texte: '60 questions en 60 minutes : anatomie, physiologie, nutrition. 15/20 requis dans chaque domaine.', couleur: 'from-violet-500/30' },
    { id: 'matieres', titre: 'Entraînement par matière', texte: `${banqueExamen.length} questions : nutrition, secours, réglementation, animation et musique, entraînement, publics, accueil et vente.`, couleur: 'from-amber-500/30' },
    { id: 'exercices', titre: 'Quels muscles travaillent ?', texte: 'Squat, fente, pompe, gainage, step… Trouvez les muscles, le corps en 3D vous montre la réponse.', couleur: 'from-rose-500/30' },
    { id: 'cartes', titre: 'Cartes : chiffres et repères', texte: 'Calories, numéros d’urgence, BPM, FC max, réglementation… à apprendre par cœur.', couleur: 'from-sky-500/30' },
    { id: 'musique', titre: 'Musique : BPM et phrases', texte: 'Métronome avec les 32 temps de la phrase, et jeu « Trouvez le BPM ».', couleur: 'from-fuchsia-500/30' },
    { id: 'seances', titre: 'Mon dossier : 6 séances', texte: 'Un modèle à remplir pour préparer le dossier écrit, à télécharger ensuite.', couleur: 'from-lime-500/30' },
    { id: 'oraux', titre: 'Préparer les oraux', texte: 'Les questions classiques des entretiens, avec les points clés à citer.', couleur: 'from-emerald-500/30' },
    { id: 'infos', titre: 'Comment se passe le CQP', texte: 'Tests d’entrée, QCM, épreuves de l’option cours collectifs, blocs communs.', couleur: 'from-cyan-500/30' },
  ]
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-4 p-5">
        <h1 className="text-2xl font-bold text-white">Examen CQP</h1>
        <ObjectifExamen />
        <div className="grid gap-3 sm:grid-cols-2">
          {MODES.map((m) => (
            <button key={m.id} type="button" onClick={() => setMode(m.id)} className={`rounded-3xl border border-slate-800 bg-gradient-to-br ${m.couleur} to-slate-900 p-5 text-left transition hover:border-slate-600`}>
              <p className="text-xl font-bold text-white">{m.titre}</p>
              <p className="mt-1 text-slate-300">{m.texte}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
