import { useState } from 'react'
import { jourLocal, useProgression } from '../lib/progression'

const CLE = 'anatomie-cqp-date-examen'
const OBJECTIF = 20

function lireDate() {
  try { return localStorage.getItem(CLE) ?? '' } catch { return '' }
}

/** Compte à rebours jusqu'à l'examen et objectif de réponses du jour. */
export default function ObjectifExamen() {
  const [date, setDate] = useState(lireDate)
  const reponses = useProgression((s) => s.reponses)
  const aujourdhui = jourLocal()
  const faites = reponses.filter((r) => jourLocal(new Date(r.t)) === aujourdhui).length
  const changer = (v: string) => { setDate(v); try { localStorage.setItem(CLE, v) } catch { /* ignore */ } }
  let jours: number | null = null
  if (date) {
    const [a, m, j] = date.split('-').map(Number)
    const cible = new Date(a, m - 1, j)
    const auj = new Date(); auj.setHours(0, 0, 0, 0)
    jours = Math.round((cible.getTime() - auj.getTime()) / 86400000)
  }
  const pct = Math.min(100, Math.round((100 * faites) / OBJECTIF))
  return (
    <div className="space-y-3 rounded-3xl border border-slate-800 bg-slate-900 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          {jours === null ? <p className="font-semibold text-white">Date de votre examen ?</p>
            : jours > 0 ? <p className="text-2xl font-bold text-white">J-{jours} <span className="text-base font-normal text-slate-400">avant l'examen</span></p>
            : jours === 0 ? <p className="text-2xl font-bold text-amber-300">C'est aujourd'hui, bon courage ! 💪</p>
            : <p className="font-semibold text-slate-300">Examen passé : changez la date si besoin.</p>}
        </div>
        <input type="date" value={date} onChange={(e) => changer(e.target.value)} aria-label="Date de l'examen"
          className="min-h-11 rounded-xl border border-slate-600 bg-slate-950 px-2 text-sm text-white [color-scheme:dark]" />
      </div>
      <div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-300">Objectif du jour : {OBJECTIF} réponses</span>
          <span className={faites >= OBJECTIF ? 'font-semibold text-green-400' : 'text-slate-400'}>{faites >= OBJECTIF ? '✅ atteint' : `${faites} / ${OBJECTIF}`}</span>
        </div>
        <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-800">
          <div className={`h-full rounded-full ${faites >= OBJECTIF ? 'bg-green-500' : 'bg-cyan-500'}`} style={{ width: pct + '%' }} />
        </div>
      </div>
    </div>
  )
}
