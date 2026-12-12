import { useEffect, useState } from 'react'
import { jour, lireJour, marquerProprietaire } from '../lib/compteur'

const NB_JOURS = 30

export default function Stats() {
  const [jours, setJours] = useState<{ j: string; n: number }[] | null>(null)
  const [erreur, setErreur] = useState(false)

  useEffect(() => {
    marquerProprietaire()
    const liste = Array.from({ length: NB_JOURS }, (_, i) => jour(new Date(Date.now() - i * 86400000)))
    Promise.all(liste.map(async (j) => ({ j, n: await lireJour(j) })))
      .then(setJours)
      .catch(() => setErreur(true))
  }, [])

  const max = Math.max(1, ...(jours ?? []).map((x) => x.n))
  const total = (jours ?? []).reduce((s, x) => s + x.n, 0)
  const nomJour = (j: string) => new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })

  return (
    <div className="h-full overflow-y-auto p-5">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-bold">Visites du site</h1>
        <p className="mt-2 text-sm text-slate-400">
          Nombre d'appareils qui ont ouvert le site chaque jour. Aucune information personnelle n'est enregistrée.
          Cet appareil n'est plus compté, pour que vos propres visites ne faussent pas les chiffres.
        </p>
        {erreur && <p className="mt-6 rounded-xl bg-red-950 p-4 text-red-200">Impossible de lire les chiffres pour le moment. Réessayez un peu plus tard.</p>}
        {!jours && !erreur && <p className="mt-6 text-slate-400">Chargement…</p>}
        {jours && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-900 p-4"><div className="text-3xl font-bold text-cyan-300">{jours[0].n}</div><div className="text-sm text-slate-400">aujourd'hui</div></div>
              <div className="rounded-2xl bg-slate-900 p-4"><div className="text-3xl font-bold text-cyan-300">{total}</div><div className="text-sm text-slate-400">sur 30 jours</div></div>
            </div>
            <ul className="mt-6 space-y-2">
              {jours.map(({ j, n }) => (
                <li key={j} className="flex items-center gap-3 text-sm">
                  <span className="w-28 shrink-0 text-slate-300">{nomJour(j)}</span>
                  <span className="h-4 rounded bg-cyan-500" style={{ width: `${(n / max) * 100}%`, minWidth: n ? 6 : 0 }} />
                  <span className="w-8 shrink-0 text-right font-semibold">{n}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
