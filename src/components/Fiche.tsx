import type { ReactNode } from 'react'
import { libelleCote, libelleType, nomDeCle, nomenclature, structuresParId, calques } from '../lib/anatomie'
import type { Structure } from '../data/types'

function Bloc({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">{titre}</h3>
      <div className="mt-1 text-[15px] leading-relaxed text-slate-100">{children}</div>
    </div>
  )
}

function Puces({ items, onClic }: { items: string[]; onClic?: (i: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <button
          key={i}
          type="button"
          onClick={onClic ? () => onClic(i) : undefined}
          className={`rounded-full bg-slate-800 px-3 py-1.5 text-sm text-slate-100 ${onClic ? 'hover:bg-slate-700' : 'cursor-default'}`}
        >
          {i}
        </button>
      ))}
    </div>
  )
}

export function EnTeteFiche({ cle, cote }: { cle: string; cote: string }) {
  const s = structuresParId.get(cle)
  const { nom, latin } = nomDeCle(cle)
  const c = libelleCote(cote)
  const type = s ? libelleType[s.type] : calques.find((x) => x.id === nomenclature[cle.slice(2)]?.layer)?.nom ?? 'Structure'
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-cyan-300">
        {type}
        {c && s?.bilateral !== false ? ` · côté ${c}` : ''}
      </p>
      <h2 className="mt-0.5 text-xl font-bold leading-tight text-white">{nom}</h2>
      {latin && <p className="text-sm italic text-slate-400">{latin}</p>}
    </div>
  )
}

export function CorpsFiche({ cle, onOuvrir }: { cle: string; onOuvrir?: (cle: string) => void }) {
  const s: Structure | undefined = structuresParId.get(cle)
  if (!s) {
    return (
      <p className="mt-4 text-sm text-slate-400">
        Fiche détaillée non disponible pour cette structure. Le nom français vient de la Terminologia Anatomica.
      </p>
    )
  }
  return (
    <div>
      {s.description && <p className="mt-3 text-[15px] leading-relaxed text-slate-300">{s.description}</p>}
      {s.type === 'muscle' && (
        <>
          <Bloc titre="Origine">{s.origine}</Bloc>
          <Bloc titre="Insertion (terminaison)">{s.insertion}</Bloc>
          <Bloc titre="Action">{s.action}</Bloc>
          {s.innervation && <Bloc titre="Innervation">{s.innervation}</Bloc>}
          <Bloc titre="Exercices de cours collectif">
            <Puces items={s.exercices} />
          </Bloc>
        </>
      )}
      {s.type === 'os' && (
        <>
          <Bloc titre="Type d'os">Os {s.typeOs}</Bloc>
          <Bloc titre="Articulations associées">
            <ul className="list-disc space-y-1 pl-5">{s.articulations.map((a) => <li key={a}>{a}</li>)}</ul>
          </Bloc>
        </>
      )}
      {s.type === 'articulation' && (
        <>
          <Bloc titre="Type">{s.typeArticulation}</Bloc>
          <Bloc titre="Mouvements possibles">
            <ul className="list-disc space-y-1 pl-5">{s.mouvements.map((a) => <li key={a}>{a}</li>)}</ul>
          </Bloc>
          <Bloc titre="Os concernés">
            <Puces
              items={s.osImpliques.map((o) => structuresParId.get(o)?.nom ?? o)}
              onClic={onOuvrir ? (nom) => { const o = s.osImpliques.find((x) => structuresParId.get(x)?.nom === nom); if (o) onOuvrir(o) } : undefined}
            />
          </Bloc>
        </>
      )}
      {s.type === 'organe' && (
        <>
          <Bloc titre="Rôle">{s.role}</Bloc>
          <Bloc titre="Lien avec l'effort physique">{s.effort}</Bloc>
        </>
      )}
    </div>
  )
}
