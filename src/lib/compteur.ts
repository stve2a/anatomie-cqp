// Compteur de visites anonyme : un nombre par jour, rien d'autre (ni nom, ni position, ni cookie).
// Une visite = un appareil qui ouvre le site dans la journée (recharger la page ne recompte pas).
const SERVICE = 'https://abacus.jasoncameron.dev'
const ESPACE = 'anatomie-cqp-k7q2m9'
const CLE_JOUR = 'anatomie-cqp-vu-le'
const CLE_PROPRIO = 'anatomie-cqp-proprio'

export function jour(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function estProprietaire(): boolean {
  try { return localStorage.getItem(CLE_PROPRIO) === '1' } catch { return false }
}

export function marquerProprietaire() {
  try { localStorage.setItem(CLE_PROPRIO, '1') } catch { /* rien */ }
}

export function compterVisite() {
  try {
    if (estProprietaire() || location.hash === '#stats') return
    const j = jour()
    if (localStorage.getItem(CLE_JOUR) === j) return
    localStorage.setItem(CLE_JOUR, j)
    fetch(`${SERVICE}/hit/${ESPACE}/v-${j}`, { mode: 'cors', credentials: 'omit' }).catch(() => {})
  } catch { /* rien */ }
}

export async function lireJour(j: string): Promise<number> {
  const r = await fetch(`${SERVICE}/get/${ESPACE}/v-${j}`, { credentials: 'omit' })
  if (r.status === 404) return 0
  if (!r.ok) throw new Error('service')
  const d = await r.json()
  return typeof d.value === 'number' ? d.value : 0
}
