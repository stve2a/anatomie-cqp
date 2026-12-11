import { useEffect, useState } from 'react'
import { Bouton, EnTete, Puce } from './commun'

const CLE = 'anatomie-cqp-seances'
const CHAMPS: { id: string; nom: string; aide: string; long?: boolean }[] = [
  { id: 'titre', nom: 'Nom de la séance', aide: 'Ex. Step débutant – endurance' },
  { id: 'public', nom: 'Public', aide: 'Ex. adultes débutants, 15 personnes, 25-50 ans' },
  { id: 'objectif', nom: 'Objectif', aide: 'Ex. améliorer l’endurance cardio et la coordination' },
  { id: 'duree', nom: 'Durée et matériel', aide: 'Ex. 45 min · steps, micro, enceinte' },
  { id: 'bpm', nom: 'Musique (BPM)', aide: 'Ex. 122 à 128 BPM, phrases de 32 temps' },
  { id: 'echauffement', nom: 'Échauffement', aide: 'Durée, montée progressive de la FC, mobilisation articulaire, mouvements de base…', long: true },
  { id: 'corps', nom: 'Corps de séance', aide: 'Blocs, exercices, méthode de construction (add-on, pyramide…), intensité, temps de récupération…', long: true },
  { id: 'retour', nom: 'Retour au calme', aide: 'Baisse progressive de l’intensité, étirements doux, respiration…', long: true },
  { id: 'options', nom: 'Options de niveau', aide: 'Version plus facile / plus difficile des exercices clés (impact, amplitude, charge…)', long: true },
  { id: 'securite', nom: 'Sécurité et consignes', aide: 'Vérification du matériel, placement, hydratation, publics à surveiller…', long: true },
  { id: 'evaluation', nom: 'Évaluation', aide: 'Comment savoir si l’objectif est atteint : ressenti (Borg), test de la parole, observation…', long: true },
]
const TYPES = ['Cardio', 'Cardio', 'Renforcement', 'Renforcement', 'Souplesse et mobilité', 'Souplesse et mobilité']
type Seance = Record<string, string>

function charger(): Seance[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) ?? 'null')
    if (Array.isArray(v) && v.length === 6) return v
  } catch { /* ignore */ }
  return TYPES.map((t) => ({ type: t }))
}

function texte(seances: Seance[]) {
  return seances.map((s, k) => [
    `SÉANCE ${k + 1} – ${s.type}${s.titre ? ' – ' + s.titre : ''}`,
    '='.repeat(40),
    ...CHAMPS.filter((c) => c.id !== 'titre').map((c) => `${c.nom} :\n${s[c.id]?.trim() || '…'}\n`),
  ].join('\n')).join('\n\n')
}

async function telecharger(contenu: string) {
  const nom = 'mes-6-seances-cqp.txt'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c = (window as any).claude
  try {
    const d = c?.use ? await c.use('downloads') : null
    if (d) { await d.save({ filename: nom, data: contenu }); return true }
  } catch { /* on essaie autrement */ }
  try {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([contenu], { type: 'text/plain;charset=utf-8' }))
    a.download = nom
    a.click()
    return true
  } catch { return false }
}

export default function Seances({ onRetour }: { onRetour: () => void }) {
  const [seances, setSeances] = useState<Seance[]>(charger)
  const [k, setK] = useState(0)
  const [message, setMessage] = useState('')
  useEffect(() => { try { localStorage.setItem(CLE, JSON.stringify(seances)) } catch { /* ignore */ } }, [seances])
  const s = seances[k]
  const maj = (id: string, v: string) => setSeances((l) => l.map((x, j) => (j === k ? { ...x, [id]: v } : x)))
  const remplis = (x: Seance) => CHAMPS.filter((c) => x[c.id]?.trim()).length

  const copier = async () => {
    try { await navigator.clipboard.writeText(texte(seances)); setMessage('Texte copié : collez-le dans votre traitement de texte.') }
    catch { setMessage('La copie n’a pas marché sur cet appareil : utilisez « Télécharger ».') }
  }
  const dl = async () => setMessage((await telecharger(texte(seances))) ? 'Fichier proposé au téléchargement.' : 'Le téléchargement n’a pas marché : utilisez « Copier le texte ».')

  return (
    <div className="flex h-full flex-col">
      <EnTete titre="Mon dossier : 6 séances" onRetour={onRetour} />
      <div className="mx-auto w-full max-w-xl space-y-4 overflow-y-auto p-5">
        <p className="text-slate-300">Le dossier présente 6 séances : cardio, renforcement, souplesse. Remplissez chaque séance : tout est enregistré automatiquement sur cet appareil.</p>
        <div className="flex flex-wrap gap-2">
          {seances.map((x, j) => (
            <Puce key={j} actif={j === k} onClick={() => setK(j)}>{j + 1}. {x.type} {remplis(x) === CHAMPS.length ? '✓' : `(${remplis(x)}/${CHAMPS.length})`}</Puce>
          ))}
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-cyan-300">Type de séance</span>
          <select value={s.type} onChange={(e) => maj('type', e.target.value)} className="min-h-12 w-full rounded-2xl border border-slate-600 bg-slate-900 px-3 text-white">
            {['Cardio', 'Renforcement', 'Souplesse et mobilité'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        {CHAMPS.map((c) => (
          <label key={c.id} className="block space-y-1">
            <span className="text-sm font-semibold text-cyan-300">{c.nom}</span>
            {c.long
              ? <textarea value={s[c.id] ?? ''} onChange={(e) => maj(c.id, e.target.value)} placeholder={c.aide} rows={4} className="w-full rounded-2xl border border-slate-600 bg-slate-900 p-3 text-[15px] text-white placeholder:text-slate-500" />
              : <input value={s[c.id] ?? ''} onChange={(e) => maj(c.id, e.target.value)} placeholder={c.aide} className="min-h-12 w-full rounded-2xl border border-slate-600 bg-slate-900 px-3 text-[15px] text-white placeholder:text-slate-500" />}
          </label>
        ))}
        <div className="flex gap-2">
          <Bouton variante="secondaire" disabled={k === 0} onClick={() => setK(k - 1)}>Précédente</Bouton>
          <Bouton className="flex-1" disabled={k === 5} onClick={() => setK(k + 1)}>Séance suivante</Bouton>
        </div>
        <div className="space-y-2 rounded-2xl border border-slate-800 p-4">
          <p className="font-semibold text-white">Récupérer mes 6 séances</p>
          <div className="flex gap-2">
            <Bouton className="flex-1" onClick={dl}>Télécharger</Bouton>
            <Bouton variante="secondaire" className="flex-1" onClick={copier}>Copier le texte</Bouton>
          </div>
          {message && <p className="text-sm text-slate-300">{message}</p>}
        </div>
      </div>
    </div>
  )
}
