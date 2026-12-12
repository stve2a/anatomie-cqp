import { useEffect, useMemo, useRef, useState } from 'react'
import Tutoriel from '../components/Tutoriel'
import Scene from '../atlas/Scene'
import { useAtlas, calquesParDefaut } from '../store/atlas'
import { calques, nomenclature, rechercher, structuresParId, type Entree } from '../lib/anatomie'
import vues from '../data/vues.json'
import type { Calque, VueRegion } from '../data/types'
import { CorpsFiche, EnTeteFiche } from '../components/Fiche'

const EXTERIEURS: Record<Calque, Calque[]> = {
  peau: [],
  muscles_superficiels: ['peau'],
  muscles_profonds: ['peau', 'muscles_superficiels'],
  squelette: ['peau', 'muscles_superficiels', 'muscles_profonds'],
  articulations: ['peau', 'muscles_superficiels', 'muscles_profonds'],
  organes: ['peau', 'muscles_superficiels', 'muscles_profonds'],
  cardio: ['peau', 'muscles_superficiels', 'muscles_profonds'],
  respiratoire: ['peau', 'muscles_superficiels', 'muscles_profonds'],
  nerveux: ['peau', 'muscles_superficiels', 'muscles_profonds'],
}

export function calqueDeCle(cle: string): Calque {
  const s = structuresParId.get(cle)
  if (s) return s.systeme
  return (nomenclature[cle.slice(2)]?.layer as Calque) ?? 'squelette'
}

/** Rend une structure visible : active son calque et rend transparents les calques qui la recouvrent. */
export function devoilerStructure(cle: string) {
  const st = useAtlas.getState()
  const c = calqueDeCle(cle)
  st.setCalque(c, { visible: true, opacite: Math.max(st.calques[c].opacite, 0.8) })
  for (const ext of EXTERIEURS[c]) {
    const e = useAtlas.getState().calques[ext]
    if (e.visible && e.opacite > 0.25) st.setCalque(ext, { opacite: 0.2 })
  }
}

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  )
}

function Recherche() {
  const [q, setQ] = useState('')
  const [ouvert, setOuvert] = useState(false)
  const res = useMemo(() => rechercher(q, 12), [q])
  const { selectionner, demanderCamera, toutAfficher } = useAtlas()
  const choisir = (e: Entree) => {
    const s = structuresParId.get(e.cle)
    const cote = s ? (s.bilateral ? 'r' : '') : 'r'
    toutAfficher()
    devoilerStructure(e.cle)
    selectionner({ cle: e.cle, cote })
    demanderCamera({ type: 'structure', cle: e.cle, cote, orienter: true })
    setQ('')
    setOuvert(false)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  return (
    <div className="relative w-full md:w-96">
      <label className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 px-3 shadow-lg backdrop-blur focus-within:border-cyan-400">
        <Icone d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOuvert(true) }}
          onFocus={() => setOuvert(true)}
          onKeyDown={(e) => { if (e.key === 'Enter' && res[0]) choisir(res[0]) }}
          placeholder="Rechercher : biceps, fémur, cœur…"
          className="h-12 w-full bg-transparent text-base text-white outline-none placeholder:text-slate-500"
          aria-label="Rechercher une structure"
        />
        {q && (
          <button type="button" onClick={() => setQ('')} className="touch-btn -mr-2 text-slate-400" aria-label="Effacer">
            <Icone d="M18 6 6 18M6 6l12 12" />
          </button>
        )}
      </label>
      {ouvert && q.length >= 2 && (
        <ul className="scrollbar-thin absolute left-0 right-0 top-14 z-30 max-h-[50vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 py-1 shadow-2xl">
          {res.length === 0 && <li className="px-4 py-3 text-slate-400">Aucun résultat</li>}
          {res.map((e) => (
            <li key={e.cle}>
              <button type="button" onClick={() => choisir(e)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-800">
                <span className="text-white">{e.nom}</span>
                <span className={`shrink-0 text-xs ${e.fiche ? 'text-cyan-300' : 'text-slate-500'}`}>{e.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PanneauCalques({ onFermer }: { onFermer: () => void }) {
  const { calques: etat, setCalque } = useAtlas()
  return (
    <div data-tuto="panneau" className="absolute inset-x-0 bottom-0 z-30 flex max-h-[50%] flex-col rounded-t-3xl border-t border-slate-700 bg-slate-900/97 shadow-2xl backdrop-blur md:inset-x-auto md:bottom-auto md:right-3 md:top-20 md:max-h-[calc(100%-6rem)] md:w-[24rem] md:rounded-2xl md:border">
      <div className="flex shrink-0 items-center justify-between px-4 pb-1 pt-3">
        <h2 className="text-lg font-semibold text-white">Calques</h2>
        <button type="button" onClick={onFermer} className="touch-btn grid place-items-center text-slate-400" aria-label="Fermer">
          <Icone d="M18 6 6 18M6 6l12 12" />
        </button>
      </div>
      <ul className="scrollbar-thin space-y-1 overflow-y-auto px-4 pb-4">
        {calques.map((c) => {
          const e = etat[c.id]
          return (
            <li key={c.id} className="flex min-h-11 items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={e.visible}
                onClick={() => setCalque(c.id, { visible: !e.visible, opacite: !e.visible && e.opacite < 0.1 ? 1 : e.opacite })}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${e.visible ? 'bg-cyan-500' : 'bg-slate-700'}`}
                aria-label={c.nom}
              >
                <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-all ${e.visible ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: c.couleur }} />
              <span className="min-w-0 flex-1 text-[14px] leading-tight text-slate-100">{c.nom}</span>
              {e.visible && (
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={e.opacite}
                  onChange={(ev) => setCalque(c.id, { opacite: Number(ev.target.value) })}
                  className="w-24 shrink-0 accent-cyan-400"
                  aria-label={'Opacité ' + c.nom}
                />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const VUES_GLOBALES = [
  { id: 'face', nom: 'Face', azimut: 0 },
  { id: 'dos', nom: 'Dos', azimut: 180 },
  { id: 'profil', nom: 'Profil', azimut: -90 },
]

export default function Atlas() {
  const st = useAtlas()
  const [panneau, setPanneau] = useState(false)
  const [ficheOuverte, setFicheOuverte] = useState(false)
  const init = useRef(false)
  useEffect(() => {
    if (!init.current) { init.current = true; if (!useAtlas.getState().camera) st.demanderCamera({ type: 'global', azimut: 0 }) }
  }, [st])
  useEffect(() => setFicheOuverte(false), [st.selection?.cle])

  const sel = st.selection
  const calquesModifies = useMemo(() => {
    const d = calquesParDefaut()
    return (Object.keys(d) as Calque[]).some((k) => {
      const a = st.calques[k], b = d[k]
      return a.visible !== b.visible || (a.visible && Math.abs(a.opacite - b.opacite) > 0.01)
    })
  }, [st.calques])
  const s = sel ? structuresParId.get(sel.cle) : undefined
  const ouvrir = (cle: string) => {
    const so = structuresParId.get(cle)
    devoilerStructure(cle)
    const cote = so?.bilateral ? sel?.cote || 'r' : ''
    st.selectionner({ cle, cote })
    st.demanderCamera({ type: 'structure', cle, cote, orienter: true })
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_center,_#1e293b_0%,_#020617_75%)]">
      <div data-tuto="scene" className={`absolute inset-x-0 top-0 transition-[bottom] md:bottom-0 ${panneau ? 'bottom-[50%]' : sel ? 'bottom-[42%]' : 'bottom-0'} ${sel ? 'md:right-[24rem]' : panneau ? 'md:right-[25.5rem]' : 'md:right-0'}`}>
        <Scene
          calques={st.calques}
          surbrillances={sel ? [{ cle: sel.cle, cote: sel.cote, couleur: st.attaches ? '#f87171' : '#22d3ee' }] : []}
          masques={st.masques}
          isole={st.isole}
          attaches={st.attaches && sel ? sel : null}
          camera={st.camera}
          onToucher={(i) => st.selectionner(i ? { cle: i.cle, cote: i.cote } : null)}
        />
      </div>

      <div data-cadre-haut className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-2 p-3">
        <div data-tuto="recherche" className="pointer-events-auto flex-1 md:flex-none"><Recherche /></div>
        <button
          type="button"
          data-tuto="calques"
          onClick={() => setPanneau((p) => !p)}
          className="pointer-events-auto flex h-12 shrink-0 items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 px-4 text-white shadow-lg backdrop-blur md:ml-auto"
          aria-expanded={panneau}
        >
          <Icone d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5" />
          <span className="hidden sm:inline">Calques</span>
        </button>
      </div>
      {panneau && <PanneauCalques onFermer={() => setPanneau(false)} />}
      <Tutoriel />

      <div data-tuto="outils" data-cadre-haut className="absolute left-3 top-20 z-10 flex flex-col gap-2">
        <button type="button" title="Recentrer la caméra" aria-label="Recentrer le corps" onClick={() => st.demanderCamera({ type: 'global', azimut: 0 })} className="touch-btn grid place-items-center rounded-2xl border border-slate-700 bg-slate-900/90 text-white">
          <Icone d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
        </button>
      </div>

      {(st.isole || st.masques.length > 0 || calquesModifies) && (
        <div className="absolute left-1/2 top-20 z-10 -translate-x-1/2">
          <button type="button" onClick={() => st.reinitialiserAffichage()} className="flex items-center gap-2 whitespace-nowrap rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg">
            <Icone d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
            Affichage par défaut
          </button>
        </div>
      )}

      <div className={`absolute inset-x-0 bottom-0 z-10 p-3 ${sel ? 'hidden md:block md:right-[24rem]' : ''}`}>
        <div data-tuto="vues" data-cadre-bas className="scrollbar-thin flex gap-2 overflow-x-auto pb-1">
          {VUES_GLOBALES.map((v) => (
            <button key={v.id} type="button" onClick={() => st.demanderCamera({ type: 'global', azimut: v.azimut })} className="h-11 shrink-0 rounded-full bg-slate-100 px-4 text-sm font-semibold text-slate-900">
              {v.nom}
            </button>
          ))}
          {(vues as VueRegion[]).map((v) => (
            <button key={v.id} type="button" onClick={() => st.demanderCamera({ type: 'vue', vue: v })} className="h-11 shrink-0 rounded-full border border-slate-600 bg-slate-900/90 px-4 text-sm text-white">
              {v.nom}
            </button>
          ))}
        </div>
      </div>

      {sel && (
        <aside
          data-tuto="fiche"
          className={`absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-3xl border-t border-slate-700 bg-slate-900/97 shadow-2xl backdrop-blur md:inset-y-0 md:left-auto md:right-0 md:w-[24rem] md:rounded-none md:border-l md:border-t-0 ${ficheOuverte ? 'max-h-[75%]' : 'max-h-[42%]'} md:max-h-none`}
        >
          <button type="button" onClick={() => setFicheOuverte((o) => !o)} className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-slate-600 md:hidden" aria-label="Agrandir la fiche" />
          <div className="flex shrink-0 items-start gap-2 px-4 pt-3 md:pt-5">
            <div className="flex-1"><EnTeteFiche cle={sel.cle} cote={sel.cote} /></div>
            <button type="button" onClick={() => st.selectionner(null)} className="touch-btn grid place-items-center rounded-full text-slate-400 hover:bg-slate-800" aria-label="Fermer la fiche">
              <Icone d="M18 6 6 18M6 6l12 12" />
            </button>
          </div>
          <div className="scrollbar-thin flex shrink-0 gap-2 overflow-x-auto px-4 py-3">
            <button type="button" onClick={() => st.demanderCamera({ type: 'structure', cle: sel.cle, cote: sel.cote })} className="h-11 shrink-0 rounded-xl bg-cyan-500 px-4 text-sm font-semibold text-slate-950">Zoomer</button>
            <button type="button" onClick={() => (st.isole ? st.isoler(null) : st.isoler(sel))} className="h-11 shrink-0 rounded-xl bg-slate-800 px-4 text-sm font-semibold text-white">{st.isole ? 'Quitter l\'isolement' : 'Isoler'}</button>
            <button type="button" onClick={() => st.masquer(sel)} className="h-11 shrink-0 rounded-xl bg-slate-800 px-4 text-sm font-semibold text-white">Masquer</button>
            {s?.type === 'muscle' && (
              <button type="button" onClick={() => { const v = !st.attaches; st.setAttaches(v); if (v) st.demanderCamera({ type: 'structure', cle: sel.cle, cote: sel.cote, attaches: true, orienter: true, marge: 0.03 }) }} className={`h-11 shrink-0 rounded-xl px-4 text-sm font-semibold ${st.attaches ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-white'}`}>
                Origine et insertion
              </button>
            )}
          </div>
          {st.attaches && (
            <p className="flex shrink-0 items-center gap-4 px-4 pb-2 text-sm text-slate-300">
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-amber-500" />Origine</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-blue-600" />Insertion</span>
            </p>
          )}
          <div className="scrollbar-thin overflow-y-auto px-4 pb-6" onClick={() => setFicheOuverte(true)}>
            <CorpsFiche cle={sel.cle} onOuvrir={ouvrir} />
          </div>
        </aside>
      )}
    </div>
  )
}
