import musclesJson from '../data/muscles.json'
import osJson from '../data/os.json'
import articulationsJson from '../data/articulations.json'
import organesJson from '../data/organes.json'
import nomenclatureJson from '../data/nomenclature.json'
import calquesJson from '../data/calques.json'
import type { Muscle, Os, Articulation, Organe, Structure, CalqueDef, Theme } from '../data/types'

export const muscles: Muscle[] = (musclesJson as Omit<Muscle, 'type'>[]).map((m) => ({ ...m, type: 'muscle' as const }))
export const os: Os[] = (osJson as Omit<Os, 'type'>[]).map((m) => ({ ...m, type: 'os' as const }))
export const articulations: Articulation[] = (articulationsJson as Omit<Articulation, 'type'>[]).map((m) => ({ ...m, type: 'articulation' as const }))
export const organes: Organe[] = (organesJson as Omit<Organe, 'type'>[]).map((m) => ({ ...m, type: 'organe' as const }))
export const structures: Structure[] = [...muscles, ...os, ...articulations, ...organes]
export const structuresParId = new Map(structures.map((s) => [s.id, s]))
export const calques = calquesJson as CalqueDef[]

export const nomenclature = nomenclatureJson as Record<string, { fr: string; la: string; layer: string }>

/** Thème de progression d'une structure. */
export function themeDe(s: Structure): Theme {
  if (s.type === 'muscle') return 'muscles'
  if (s.type === 'os') return 'os'
  if (s.type === 'articulation') return 'articulations'
  return 'physiologie'
}

export const libelleType: Record<Structure['type'], string> = {
  muscle: 'Muscle',
  os: 'Os',
  articulation: 'Articulation',
  organe: 'Organe',
}

// ---------- Correspondance objet 3D -> fiche ----------
const exact = new Map<string, string>()
const motifs: { re: RegExp; id: string }[] = []
for (const s of structures) {
  for (const p of s.modele3d ?? []) {
    if (p.includes('*')) {
      const re = new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$')
      motifs.push({ re, id: s.id })
    } else exact.set(p, s.id)
  }
}
const cache = new Map<string, string | null>()
export function ficheDuMaillage(zname: string): string | null {
  if (cache.has(zname)) return cache.get(zname)!
  let id = exact.get(zname) ?? null
  if (!id) for (const m of motifs) if (m.re.test(zname)) { id = m.id; break }
  cache.set(zname, id)
  return id
}

/** Clé d'une structure : id de la fiche, ou "z:" + nom anglais du modèle s'il n'y a pas de fiche. */
export function cleDuMaillage(zname: string): string {
  return ficheDuMaillage(zname) ?? 'z:' + zname
}

export function nomDeCle(cle: string): { nom: string; latin: string } {
  if (cle.startsWith('z:')) {
    const z = cle.slice(2)
    const n = nomenclature[z]
    return { nom: majuscule(n?.fr || z), latin: n?.la || '' }
  }
  const s = structuresParId.get(cle)
  return { nom: s?.nom ?? cle, latin: s?.latin ?? '' }
}

export function majuscule(t: string) {
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t
}

export function libelleCote(cote: string) {
  return cote === 'r' ? 'droit' : cote === 'l' ? 'gauche' : ''
}

// ---------- Recherche ----------
export function normaliser(t: string) {
  return t.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
}

export interface Entree { cle: string; nom: string; detail: string; texte: string; fiche: boolean }
const index: Entree[] = []
for (const s of structures) {
  index.push({ cle: s.id, nom: s.nom, detail: libelleType[s.type], texte: normaliser(s.nom + ' ' + s.latin), fiche: true })
}
for (const [z, n] of Object.entries(nomenclature)) {
  if (ficheDuMaillage(z)) continue
  const nom = majuscule(n.fr || z)
  index.push({ cle: 'z:' + z, nom, detail: calques.find((c) => c.id === n.layer)?.nom ?? '', texte: normaliser(nom + ' ' + n.la + ' ' + z), fiche: false })
}

export function rechercher(q: string, max = 10): Entree[] {
  const n = normaliser(q)
  if (n.length < 2) return []
  const mots = n.split(' ')
  const res: { e: Entree; score: number }[] = []
  for (const e of index) {
    if (!mots.every((m) => e.texte.includes(m))) continue
    let score = e.fiche ? 0 : 10
    if (e.texte.startsWith(n)) score -= 5
    else if (e.texte.includes(' ' + mots[0])) score -= 2
    score += e.nom.length / 40
    res.push({ e, score })
  }
  return res.sort((a, b) => a.score - b.score).slice(0, max).map((r) => r.e)
}

export function melanger<T>(t: T[]): T[] {
  const a = [...t]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
