import { relancerTuto } from '../components/Tutoriel'
import Installation from '../components/Installation'

export default function APropos() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 p-5 text-[15px] leading-relaxed text-slate-300">
        <h1 className="text-2xl font-bold text-white">À propos</h1>
        <p>
          Application de révision de l'anatomie pour le CQP Instructeur Fitness, option cours collectifs. Votre progression est enregistrée
          uniquement dans ce navigateur, sur cet appareil.
        </p>
        <button type="button" onClick={() => { relancerTuto(); location.hash = 'atlas' }} className="min-h-12 rounded-2xl bg-cyan-500 px-5 font-semibold text-slate-950">
          Revoir le guide de découverte
        </button>

        <Installation />

        <section>
          <h2 className="mb-2 text-lg font-semibold text-white">Mode d'emploi rapide</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Un doigt : faire tourner le corps. Deux doigts : zoomer (pincer) et déplacer.</li>
            <li>Sur ordinateur : clic gauche pour tourner, molette pour zoomer, clic droit pour déplacer.</li>
            <li>Touchez une structure pour l'illuminer et ouvrir sa fiche.</li>
            <li>Le bouton « Calques » affiche ou masque la peau, les muscles, le squelette, les organes… avec un curseur d'opacité.</li>
            <li>Sur la fiche d'un muscle, « Origine et insertion » montre ses points d'attache sur les os.</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-white">Modèle 3D, licences et attributions</h2>
          <ul className="space-y-3">
            <li className="rounded-2xl bg-slate-900 p-4">
              <p className="font-semibold text-white">Z-Anatomy : the libre 3D atlas of anatomy</p>
              <p>Licence Creative Commons Attribution - Partage dans les mêmes conditions 4.0 (CC BY-SA 4.0).</p>
              <a className="text-cyan-300 underline" href="https://github.com/Z-Anatomy/Models-of-human-anatomy">github.com/Z-Anatomy</a>
            </li>
            <li className="rounded-2xl bg-slate-900 p-4">
              <p className="font-semibold text-white">BodyParts3D, © The Database Center for Life Science (DBCLS)</p>
              <p>Modèles d'origine utilisés par Z-Anatomy. Licence CC BY-SA 2.1 Japon (versions publiées actuellement : CC BY 4.0).</p>
              <a className="text-cyan-300 underline" href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html">dbarchive.biosciencedbc.jp</a>
            </li>
            <li className="rounded-2xl bg-slate-900 p-4">
              <p className="font-semibold text-white">Noms anatomiques français et latins</p>
              <p>Terminologia Anatomica 2 (TA2), table fournie par le projet Z-Anatomy.</p>
            </li>
          </ul>
          <p className="mt-3">
            Modifications apportées : simplification des maillages (réduction du nombre de polygones), conversion au format glTF (.glb),
            découpage par système et compression. Le modèle 3D modifié est diffusé sous la même licence CC BY-SA 4.0.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-semibold text-white">Contenu pédagogique</h2>
          <p>
            Les fiches (origines, insertions, actions, exercices) et les questions ont été rédigées à partir des références classiques d'anatomie
            fonctionnelle. Selon les manuels, certaines descriptions varient légèrement : en cas de doute, suivez votre support de formation.
          </p>
        </section>
      </div>
    </div>
  )
}
