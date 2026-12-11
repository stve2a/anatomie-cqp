import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useAtlas } from '../store/atlas'
import { structuresParId } from '../lib/anatomie'
import { dejaInstalle, explicationInstallation } from '../lib/installation'

const CLE = 'anatomie-cqp-tuto'
export function tutoFait(): boolean {
  try { return localStorage.getItem(CLE) === 'fait' } catch { return true }
}
function marquerFait() {
  try { localStorage.setItem(CLE, 'fait') } catch { /* ignore */ }
}
/** Relance le guide (bouton dans « À propos »). */
export function relancerTuto() {
  try { localStorage.removeItem(CLE) } catch { /* ignore */ }
  window.dispatchEvent(new Event('relancer-tuto'))
}

type Etat = ReturnType<typeof useAtlas.getState>
interface Etape {
  cible?: string // valeur de data-tuto
  titre: string
  texte: string
  /** Condition pour passer à l'étape suivante (vérifiée en continu). Sans condition : bouton « Suivant ». */
  fini?: (e: Etat, ctx: { glisse: boolean; panneau: boolean }) => boolean
  /** Si renvoie vrai, l'étape propose aussi un bouton « Suivant » (action impossible). */
  sansAction?: (e: Etat) => boolean
  bouton?: string
  /** Forcer la bulle en haut ou en bas. */
  position?: 'haut' | 'bas'
}

const estMuscle = (e: Etat) => !!e.selection && structuresParId.get(e.selection.cle)?.type === 'muscle'
const panneauOuvert = () => document.querySelector('[data-tuto="calques"]')?.getAttribute('aria-expanded') === 'true'

const ETAPES: Etape[] = [
  { titre: 'Bienvenue 👋', texte: 'Ce petit guide vous montre tout ce que le site sait faire. Il faut environ 1 minute : faites chaque geste demandé pour avancer.', bouton: 'Commencer' },
  { cible: 'scene', titre: 'Faire tourner le corps', texte: 'Glissez un doigt sur le corps pour le faire tourner. (Avec deux doigts, pincez pour zoomer.)', fini: (_, c) => c.glisse },
  { cible: 'scene', titre: 'Toucher une structure', texte: 'Touchez un muscle sur le corps, par exemple sur le bras ou la cuisse.', fini: (e) => !!e.selection },
  { cible: 'fiche', titre: 'La fiche', texte: 'Voici sa fiche : nom en français et en latin, origine, insertion, action et exercices. Appuyez sur « Origine et insertion » (faites glisser les boutons vers la gauche si besoin) pour voir où le muscle s\'attache sur les os.', fini: (e) => e.attaches, sansAction: (e) => !estMuscle(e) },
  { cible: 'fiche', titre: 'Isoler, masquer, fermer', texte: '« Isoler » montre la structure toute seule, « Masquer » la cache. Fermez maintenant la fiche avec la croix ✕.', fini: (e) => !e.selection },
  { cible: 'calques', titre: 'Les calques', texte: 'Touchez ce bouton pour ouvrir les calques : peau, muscles, squelette, organes, cœur et vaisseaux, nerfs…', fini: (_, c) => c.panneau },
  { cible: 'panneau', titre: 'Enlever une couche', texte: 'Désactivez « Muscles superficiels » pour voir les muscles profonds en dessous. Le curseur règle la transparence.', fini: (e) => !e.calques.muscles_superficiels.visible, position: 'haut' },
  { cible: 'panneau', titre: 'Remettre et fermer', texte: 'Réactivez « Muscles superficiels », puis fermez les calques.', fini: (e, c) => e.calques.muscles_superficiels.visible && !c.panneau, position: 'haut' },
  { cible: 'vues', titre: 'Les vues rapides', texte: 'Touchez « Dos » pour voir le corps de dos. Les autres boutons zooment sur une région (épaule, genou…).', fini: (e) => e.camera?.type === 'global' && e.camera.azimut === 180 },
  { cible: 'recherche', titre: 'La recherche', texte: 'Tapez « biceps » dans la barre de recherche, puis choisissez « Biceps brachial ».', fini: (e) => e.selection?.cle === 'biceps_brachial' },
  { cible: 'outils', titre: 'Retrouver la vue', texte: 'Ce bouton recentre le corps si vous êtes perdu. Et si vous masquez des structures ou changez les calques, un bouton « Affichage par défaut » apparaît en haut pour tout remettre comme au départ.', bouton: 'Suivant' },
  { cible: 'nav', titre: 'Révision et Progrès', texte: '« Révision » : quiz sur le corps en 3D, « Quels muscles travaillent ? », QCM d\'anatomie et cartes mémoire. « Progrès » : vos scores, vos points faibles, le compte à rebours jusqu\'à l\'examen et l\'objectif du jour.', bouton: 'Suivant' },
  { cible: 'nav', titre: 'L\'onglet Examen', texte: 'Examen blanc en conditions réelles, questions sur toutes les matières, muscles des exercices, cartes « chiffres et repères », métronome pour travailler les BPM et les phrases de 32 temps, modèle pour le dossier des 6 séances, et préparation des oraux.', bouton: 'Suivant' },
  ...(dejaInstalle ? [] : [{ titre: '📱 Comme une application', texte: explicationInstallation() + ' Vous retrouverez cette explication dans « À propos ».', bouton: 'C\'est parti !' }]),
]

export default function Tutoriel() {
  const [actif, setActif] = useState(() => !tutoFait())
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [glisse, setGlisse] = useState(false)
  const [panneau, setPanneau] = useState(false)
  const etat = useAtlas()
  const bulle = useRef<HTMLDivElement>(null)
  const etape = ETAPES[i]

  useEffect(() => {
    const f = () => { setI(0); setGlisse(false); setActif(true) }
    window.addEventListener('relancer-tuto', f)
    return () => window.removeEventListener('relancer-tuto', f)
  }, [])

  // Détection du glissé sur la scène 3D.
  useEffect(() => {
    if (!actif || etape?.cible !== 'scene' || glisse) return
    const el = document.querySelector('[data-tuto="scene"]')
    if (!el) return
    let x0 = 0, y0 = 0, bas = false
    const down = (e: Event) => { const p = e as PointerEvent; bas = true; x0 = p.clientX; y0 = p.clientY }
    const move = (e: Event) => { const p = e as PointerEvent; if (bas && Math.hypot(p.clientX - x0, p.clientY - y0) > 50) setGlisse(true) }
    const up = () => { bas = false }
    el.addEventListener('pointerdown', down, true)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', up, true)
    return () => { el.removeEventListener('pointerdown', down, true); window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true) }
  }, [actif, etape, glisse])

  // Suivi de la position de l'élément ciblé et passage automatique à l'étape suivante.
  useLayoutEffect(() => {
    if (!actif || !etape) return
    let raf = 0
    const tick = () => {
      const el = etape.cible ? document.querySelector(`[data-tuto="${etape.cible}"]`) : null
      const r = el?.getBoundingClientRect() ?? null
      const ouvert = panneauOuvert()
      setPanneau((o) => (o === ouvert ? o : ouvert))
      setRect((old) => (old && r && old.x === r.x && old.y === r.y && old.width === r.width && old.height === r.height ? old : r))
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [actif, etape])

  const finie = !!etape?.fini?.(etat, { glisse, panneau })
  useEffect(() => {
    if (!actif || !finie) return
    const t = setTimeout(() => setI((k) => k + 1), 700)
    return () => clearTimeout(t)
  }, [actif, finie])

  useEffect(() => { if (actif && i >= ETAPES.length) { marquerFait(); setActif(false) } }, [actif, i])

  if (!actif || !etape) return null
  const fermer = () => { marquerFait(); setActif(false) }
  const montrerBouton = !etape.fini || etape.sansAction?.(etat)
  const m = 6
  // Bulle en haut si la cible est en bas de l'écran, sinon en bas.
  const enHaut = etape.position ? etape.position === 'haut' : rect ? rect.top + rect.height / 2 > window.innerHeight * 0.55 : false
  const cibleScene = etape.cible === 'scene'

  return (
    <div className="pointer-events-none fixed inset-0 z-[60]" aria-live="polite">
      {rect && !cibleScene ? (
        <div className="absolute rounded-2xl transition-all duration-300"
          style={{ left: rect.left - m, top: rect.top - m, width: rect.width + 2 * m, height: rect.height + 2 * m, boxShadow: '0 0 0 4px #22d3ee, 0 0 0 9999px rgba(2,6,23,0.55)' }} />
      ) : !etape.cible ? <div className="absolute inset-0 bg-slate-950/60" /> : null}
      <div ref={bulle}
        className={`pointer-events-auto absolute inset-x-3 mx-auto max-w-md rounded-3xl border border-cyan-500/50 bg-slate-900 p-4 shadow-2xl ${!etape.cible ? 'top-1/3' : enHaut ? 'top-20' : 'bottom-24'}`}>
        <div className="mb-1 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">Guide · {i + 1} / {ETAPES.length}</p>
          <button type="button" onClick={fermer} className="text-sm text-slate-400 underline">Passer le guide</button>
        </div>
        <p className="text-lg font-bold text-white">{finie ? '✅ Bravo !' : etape.titre}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-slate-300">{etape.texte}</p>
        {montrerBouton && !finie && (
          <button type="button" onClick={() => setI(i + 1)} className="mt-3 min-h-12 w-full rounded-2xl bg-cyan-500 font-semibold text-slate-950">
            {etape.bouton ?? 'Suivant'}
          </button>
        )}
      </div>
    </div>
  )
}
