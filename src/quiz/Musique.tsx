import { useEffect, useRef, useState } from 'react'
import { Bouton, EnTete, Puce } from './commun'
import { useProgression } from '../lib/progression'

const PRESETS = [
  { nom: 'Retour au calme', bpm: 100 },
  { nom: 'Step', bpm: 124 },
  { nom: 'Renforcement', bpm: 128 },
  { nom: 'Cardio / LIA', bpm: 140 },
]

let ctxPartage: AudioContext | null = null
/** À appeler pendant un clic : iOS n'autorise le son que s'il démarre sur un geste. */
function debloquerAudio() {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return
  ctxPartage ??= new Ctx()
  if (ctxPartage.state === 'suspended') ctxPartage.resume()
}

/** Métronome Web Audio : appelle onTemps(n) à chaque temps (n = 0..31 dans la phrase). */
function useMetronome(bpm: number, actif: boolean, son: boolean, onTemps: (n: number) => void) {
  const cb = useRef(onTemps)
  cb.current = onTemps
  useEffect(() => {
    if (!actif) return
    const ctx = son ? ctxPartage : null
    const periode = 60 / bpm
    let prochain = (ctx?.currentTime ?? performance.now() / 1000) + 0.1
    let n = 0
    const timers: number[] = []
    const planifier = () => {
      const maintenant = ctx?.currentTime ?? performance.now() / 1000
      while (prochain < maintenant + 0.15) {
        const k = n % 32
        if (ctx) {
          const o = ctx.createOscillator(), g = ctx.createGain()
          o.frequency.value = k === 0 ? 1600 : k % 8 === 0 ? 1150 : 800
          g.gain.setValueAtTime(k % 8 === 0 ? 0.6 : 0.3, prochain)
          g.gain.exponentialRampToValueAtTime(0.001, prochain + 0.06)
          o.connect(g).connect(ctx.destination)
          o.start(prochain); o.stop(prochain + 0.07)
        }
        const delai = Math.max(0, (prochain - maintenant) * 1000)
        timers.push(window.setTimeout(() => cb.current(k), delai))
        prochain += periode
        n++
      }
    }
    const t = window.setInterval(planifier, 25)
    planifier()
    return () => { clearInterval(t); timers.forEach(clearTimeout) }
  }, [bpm, actif, son])
}

function Phrase({ temps }: { temps: number | null }) {
  return (
    <div className="space-y-2">
      {[0, 1, 2, 3].map((h) => (
        <div key={h} className="flex gap-1.5">
          {Array.from({ length: 8 }, (_, t) => {
            const k = h * 8 + t
            const on = temps === k
            return (
              <div key={t} className={`grid h-10 flex-1 place-items-center rounded-lg text-sm font-bold transition-colors duration-75 ${on ? (k === 0 ? 'bg-amber-400 text-slate-950' : 'bg-cyan-400 text-slate-950') : k === 0 ? 'bg-amber-500/20 text-amber-300' : t === 0 ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-400'}`}>
                {t + 1}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function Metronome() {
  const [bpm, setBpm] = useState(128)
  const [actif, setActif] = useState(false)
  const [temps, setTemps] = useState<number | null>(null)
  useMetronome(bpm, actif, true, setTemps)
  useEffect(() => { if (!actif) setTemps(null) }, [actif])
  return (
    <div className="space-y-4">
      <p className="text-slate-300">Une phrase musicale = <b className="text-white">4 « huit » = 32 temps</b>. Le <span className="font-semibold text-amber-300">temps orange</span> est le début de la phrase (le « top ») : c'est là qu'on démarre un enchaînement. Comptez à voix haute « 5, 6, 7, 8 » avant chaque changement.</p>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => <Puce key={p.nom} actif={bpm === p.bpm} onClick={() => setBpm(p.bpm)}>{p.nom} · {p.bpm}</Puce>)}
      </div>
      <p className="text-xs text-slate-500">Valeurs indicatives : elles varient selon les concepts de cours et le niveau du groupe.</p>
      <div className="flex items-center gap-4">
        <span className="w-24 text-3xl font-bold text-white">{bpm}<span className="ml-1 text-sm font-normal text-slate-400">BPM</span></span>
        <input type="range" min={60} max={170} value={bpm} onChange={(e) => setBpm(+e.target.value)} className="flex-1 accent-cyan-400" aria-label="Tempo en BPM" />
      </div>
      <Phrase temps={temps} />
      {temps !== null && <p className="text-center text-slate-300">Huit n° {Math.floor(temps / 8) + 1} · temps {(temps % 8) + 1}</p>}
      <Bouton className="w-full" onClick={() => { debloquerAudio(); setActif((a) => !a) }}>{actif ? 'Arrêter' : 'Démarrer le métronome'}</Bouton>
    </div>
  )
}

function TrouverBpm() {
  const [cible, setCible] = useState<number | null>(null)
  const [ecoute, setEcoute] = useState(false)
  const [taps, setTaps] = useState<number[]>([])
  const [flash, setFlash] = useState(false)
  const [resultat, setResultat] = useState<{ estime: number; ok: boolean } | null>(null)
  const enregistrer = useProgression((s) => s.enregistrer)
  useMetronome(cible ?? 120, ecoute, true, () => { setFlash(true); setTimeout(() => setFlash(false), 90) })

  const nouveau = () => { debloquerAudio(); setCible(100 + Math.round(Math.random() * 50)); setTaps([]); setResultat(null); setEcoute(true) }
  const taper = () => {
    if (!cible || resultat) return
    const t = [...taps, performance.now()].slice(-12)
    setTaps(t)
    if (t.length >= 10) {
      const ecarts = t.slice(1).map((x, k) => x - t[k])
      const moy = ecarts.reduce((a, b) => a + b, 0) / ecarts.length
      const estime = Math.round(60000 / moy)
      const ok = Math.abs(estime - cible) <= 5
      setResultat({ estime, ok })
      setEcoute(false)
      enregistrer('pedagogie', 'bpm', 'Trouver le BPM d\'une musique', ok)
    }
  }
  return (
    <div className="space-y-4">
      <p className="text-slate-300">Le site joue un tempo inconnu. Tapez en rythme sur le gros bouton (10 fois) : le site calcule le BPM que vous avez tapé. Réussi si vous êtes à 5 BPM près.</p>
      {!cible || resultat ? (
        <>
          {resultat && (
            <div className="rounded-2xl bg-slate-900 p-4">
              <p className={`text-xl font-bold ${resultat.ok ? 'text-green-400' : 'text-orange-400'}`}>{resultat.ok ? 'Bravo !' : 'Presque !'}</p>
              <p className="text-slate-300">Vous avez tapé <b className="text-white">{resultat.estime} BPM</b>. Le tempo était de <b className="text-white">{cible} BPM</b>.</p>
            </div>
          )}
          <Bouton className="w-full" onClick={nouveau}>{resultat ? 'Un autre tempo' : 'Écouter un tempo'}</Bouton>
        </>
      ) : (
        <>
          <div className={`mx-auto h-4 w-4 rounded-full ${flash ? 'bg-cyan-400' : 'bg-slate-700'}`} aria-hidden />
          <button type="button" onPointerDown={taper} className="grid h-48 w-full place-items-center rounded-3xl bg-cyan-500 text-2xl font-bold text-slate-950 active:bg-cyan-300">
            Tapez ici · {Math.min(taps.length, 10)} / 10
          </button>
        </>
      )}
    </div>
  )
}

export default function Musique({ onRetour }: { onRetour: () => void }) {
  const [onglet, setOnglet] = useState<'metronome' | 'jeu'>('metronome')
  return (
    <div className="flex h-full flex-col">
      <EnTete titre="Musique : BPM et phrases" onRetour={onRetour} />
      <div className="mx-auto w-full max-w-xl space-y-4 overflow-y-auto p-5">
        <div className="flex gap-2">
          <Puce actif={onglet === 'metronome'} onClick={() => setOnglet('metronome')}>Métronome 32 temps</Puce>
          <Puce actif={onglet === 'jeu'} onClick={() => setOnglet('jeu')}>Trouver le BPM</Puce>
        </div>
        {onglet === 'metronome' ? <Metronome /> : <TrouverBpm />}
        <p className="text-xs text-slate-500">Pensez à monter le son du téléphone (et à désactiver le mode silencieux sur iPhone).</p>
      </div>
    </div>
  )
}
