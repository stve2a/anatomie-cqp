import * as THREE from 'three'
import type { Calque } from '../data/types'

/** Informations sur chaque objet 3D chargé (un os, un muscle, un ligament...). */
export interface InfoMaillage {
  mesh: THREE.Mesh
  materiau: THREE.MeshStandardMaterial
  zname: string
  cote: string
  calque: Calque | 'attache'
  cle: string
  couleur: THREE.Color
  /** Pour les zones d'attache : origine ou terminaison d'un muscle. */
  attache?: 'origine' | 'insertion'
  fichier: string
}

export function correspond(info: InfoMaillage, cle: string, cote: string) {
  return info.cle === cle && (cote === '' || info.cote === '' || info.cote === cote) && info.calque !== 'attache'
}

export function boiteDe(infos: InfoMaillage[]): THREE.Box3 | null {
  if (!infos.length) return null
  const b = new THREE.Box3()
  for (const i of infos) b.expandByObject(i.mesh)
  return b.isEmpty() ? null : b
}

/** Liste des objets 3D d'une scène. Chaque vue 3D a la sienne. */
export class Registre {
  items: InfoMaillage[] = []
  /** Fichiers 3D déjà affichés. */
  fichiers = new Set<string>()
  private abonnes = new Set<() => void>()

  ajouter(infos: InfoMaillage[]) {
    this.items.push(...infos)
    this.abonnes.forEach((f) => f())
  }
  retirer(infos: InfoMaillage[]) {
    const s = new Set(infos)
    this.items = this.items.filter((i) => !s.has(i))
    this.abonnes.forEach((f) => f())
  }
  abonner(f: () => void) {
    this.abonnes.add(f)
    return () => void this.abonnes.delete(f)
  }
  maillagesDe(cle: string, cote = '') {
    return this.items.filter((m) => correspond(m, cle, cote))
  }
}
