import { Suspense, use, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { CameraControls } from '@react-three/drei'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import type { Calque } from '../data/types'
import { calques as defsCalques, cleDuMaillage, ficheDuMaillage, structuresParId } from '../lib/anatomie'
import type { EtatCalques, DemandeCamera, Selection } from '../store/atlas'
import Garde3D from '../components/Garde3D'
import { Registre, correspond, boiteDe, type InfoMaillage } from './registre'

const BASE = import.meta.env.BASE_URL + 'models/'

/**
 * Adresses des modèles 3D. Par défaut : dossier models/. Si un fichier modeles.json existe
 * à côté de la page (ex. { "squelette": "https://.../squelette.glb" }), ses adresses sont utilisées.
 */
let promesseUrls: Promise<Record<string, string>> | null = null
function chargerUrls() {
  promesseUrls ??= fetch(import.meta.env.BASE_URL + 'modeles.json')
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
  return promesseUrls
}
function useUrls() {
  const [u, setU] = useState<Record<string, string> | null>(null)
  useEffect(() => { chargerUrls().then(setU) }, [])
  return u
}

/** Fichiers .glb et calques qu'ils contiennent. */
const FICHIERS: { nom: string; calques: Calque[] }[] = [
  { nom: 'squelette', calques: ['squelette'] },
  { nom: 'muscles', calques: ['muscles_superficiels', 'muscles_profonds', 'respiratoire'] },
  { nom: 'articulations', calques: ['articulations'] },
  { nom: 'organes', calques: ['organes', 'respiratoire'] },
  { nom: 'cardio', calques: ['cardio'] },
  { nom: 'nerveux', calques: ['nerveux'] },
  { nom: 'peau', calques: ['peau'] },
]

export interface Surbrillance { cle: string; cote: string; couleur: string; opacite?: number }

export interface SceneProps {
  calques: EtatCalques
  surbrillances?: Surbrillance[]
  masques?: string[]
  isole?: Selection | null
  /** Affiche les zones d'origine et de terminaison du muscle sélectionné. */
  attaches?: Selection | null
  camera?: DemandeCamera | null
  onToucher?: (info: { cle: string; cote: string; zname: string } | null) => void
}

const couleurCalque = Object.fromEntries(defsCalques.map((c) => [c.id, c.couleur])) as Record<Calque, string>
const VEINE = /\b(vein|veins|vena|venous|sinus)\b/i
const NERF = /(nerve|branch|plexus|ganglion|root|trunk|cord of brachial|division of)/i

function couleurPour(calque: Calque, zname: string, fiche: string | null): string {
  const s = fiche ? structuresParId.get(fiche) : undefined
  if (s?.couleur) return s.couleur
  switch (calque) {
    case 'cardio':
      return VEINE.test(zname) ? '#3159a8' : '#c0262d'
    case 'nerveux':
      return NERF.test(zname) ? '#e9d46a' : '#e6c3bb'
    case 'respiratoire':
      if (/lung/i.test(zname)) return '#e9a3a8'
      if (/(diaphragm|intercostal|muscle)/i.test(zname)) return '#a83228'
      return '#dfe8ee'
    case 'organes':
      return '#c98a70'
    default:
      return couleurCalque[calque]
  }
}

function calqueEffectif(userLayer: string, fiche: string | null): Calque {
  const s = fiche ? structuresParId.get(fiche) : undefined
  if (s && (userLayer === 'muscles_superficiels' || userLayer === 'muscles_profonds') && s.type === 'muscle' && s.systeme !== 'respiratoire') return s.systeme
  return userLayer as Calque
}

/** Charge un modèle : .glb binaire, ou .json contenant le .glb encodé en base64 ({ "glb": "..." }). */
const modelesCharges = new Map<string, Promise<GLTF>>()
function chargerModele(url: string): Promise<GLTF> {
  let p = modelesCharges.get(url)
  if (!p) {
    p = fetch(url)
      .then(async (r) => {
        if (!r.ok) throw new Error('Modèle introuvable : ' + url)
        if (url.endsWith('.json')) {
          const { glb } = (await r.json()) as { glb: string }
          const bin = atob(glb)
          const octets = new Uint8Array(bin.length)
          for (let i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i)
          return octets.buffer
        }
        return r.arrayBuffer()
      })
      .then((buf) => new GLTFLoader().parseAsync(buf, ''))
    modelesCharges.set(url, p)
  }
  return p
}

function Fichier({ nom, registre, url }: { nom: string; registre: Registre; url: string }) {
  const gltf = use(chargerModele(url))
  const { racine, infos } = useMemo(() => {
    const scene = gltf.scene.clone(true)
    const infos: InfoMaillage[] = []
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const ud = (mesh.userData?.zname ? mesh.userData : mesh.parent?.userData) ?? {}
      const zname: string = ud.zname ?? mesh.name
      const fiche = ficheDuMaillage(zname)
      const estAttache = nom === 'insertions'
      const calque = estAttache ? 'attache' : calqueEffectif(ud.layer ?? 'squelette', fiche)
      const attache = estAttache ? (ud.kind as 'origine' | 'insertion') : undefined
      const couleur = new THREE.Color(
        estAttache ? (attache === 'origine' ? '#f59e0b' : '#2563eb') : couleurPour(calque as Calque, zname, fiche),
      )
      const materiau = new THREE.MeshStandardMaterial({ color: couleur.clone(), roughness: 0.6, metalness: 0.02 })
      if (estAttache) {
        materiau.polygonOffset = true
        materiau.polygonOffsetFactor = -4
        materiau.polygonOffsetUnits = -4
        mesh.renderOrder = 2
      }
      mesh.visible = false
      infos.push({ mesh, materiau, zname, cote: ud.side ?? '', calque, cle: cleDuMaillage(zname), couleur, attache, fichier: nom })
    })
    return { racine: scene, infos }
  }, [gltf, nom])
  useEffect(() => {
    for (const i of infos) i.mesh.material = i.materiau
    registre.fichiers.add(nom)
    registre.ajouter(infos)
    return () => { registre.fichiers.delete(nom); registre.retirer(infos) }
  }, [infos, registre, nom])
  return <primitive object={racine} />
}

function appliquerVisuels(registre: InfoMaillage[], p: SceneProps) {
  const hl = p.surbrillances ?? []
  const masques = new Set(p.masques ?? [])
  const att = p.attaches
  for (const m of registre) {
    const mat = m.materiau
    if (m.calque === 'attache') {
      const cleMuscle = ficheDuMaillage(m.zname)
      m.mesh.visible = !!att && cleMuscle === att.cle && (att.cote === '' || m.cote === att.cote)
      continue
    }
    const c = p.calques[m.calque] ?? { visible: false, opacite: 1 }
    let visible = c.visible && c.opacite > 0.02
    let opacite = c.opacite
    if (masques.has(m.cle + '|' + m.cote) || masques.has(m.cle + '|')) visible = false
    if (p.isole) visible = correspond(m, p.isole.cle, p.isole.cote)
    const h = hl.find((s) => correspond(m, s.cle, s.cote))
    if (att) {
      if (m.calque === 'squelette') { visible = true; opacite = 1 }
      else if (h) { visible = true; opacite = 0.35 }
      else if (m.calque.startsWith('muscles') || m.calque === 'peau') visible = false
    }
    if (h && !att) { visible = true; opacite = h.opacite ?? 1 }
    m.mesh.visible = visible
    if (h) {
      mat.color.set(h.couleur)
      mat.emissive.set(h.couleur).multiplyScalar(0.45)
    } else {
      mat.color.copy(m.couleur)
      mat.emissive.setRGB(0, 0, 0)
    }
    const transparent = opacite < 0.999
    if (mat.transparent !== transparent) { mat.transparent = transparent; mat.needsUpdate = true }
    mat.opacity = opacite
    mat.depthWrite = !transparent
  }
}

const AXE_Y = new THREE.Vector3(0, 1, 0)

/**
 * Angle de caméra pour bien voir une structure : on compare sa position à celle des os voisins.
 * Devant les os -> vue de face, derrière -> vue de dos, à côté -> vue de profil.
 */
function orientation(infos: InfoMaillage[], tous: InfoMaillage[]): number | null {
  const os = tous
    .filter((m) => m.calque === 'squelette' && !infos.includes(m))
    .map((m) => {
      const bo = new THREE.Box3().setFromObject(m.mesh)
      const t = bo.getSize(new THREE.Vector3())
      return { bo, c: bo.getCenter(new THREE.Vector3()), v: t.x * t.y * t.z }
    })
  if (!os.length) return null
  let dz = 0
  let x = 0
  let n = 0
  for (const i of infos) {
    const c = new THREE.Box3().setFromObject(i.mesh).getCenter(new THREE.Vector3())
    let best = os[0]
    let bd = Infinity
    for (const o of os) {
      const d = o.bo.distanceToPoint(c)
      if (d < bd - 1e-4 || (Math.abs(d - bd) <= 1e-4 && o.v < best.v)) { best = o; bd = d }
    }
    dz += c.z - best.c.z
    x += c.x
    n++
  }
  if (!n) return null
  dz /= n
  x /= n
  if (dz > 0.008) return 0
  if (dz < -0.008) return Math.PI
  if (Math.abs(x) < 0.05) return 0
  return x > 0 ? Math.PI / 2 : -Math.PI / 2
}

function Controleur(props: SceneProps & { fichiersActifs: string[]; reg: Registre; urls: Record<string, string> }) {
  const reg = props.reg
  const ref = useRef<CameraControls>(null)
  const { camera, size, gl, scene } = useThree()
  const [ver, setVer] = useState(0)
  const faite = useRef(0)
  const idVu = useRef(0)
  const debutDemande = useRef(0)
  const tailleVue = useRef({ w: 0, h: 0 })
  const propsRef = useRef(props)
  propsRef.current = props

  useEffect(() => reg.abonner(() => setVer((v) => v + 1)), [reg])
  useEffect(() => {
    appliquerVisuels(reg.items, props)
  })

  // Cadrage de la caméra sur une boîte, à un angle donné.
  const cadrer = (boite: THREE.Box3, azimut?: number, polaire?: number, marge = 0, serre = false) => {
    const c = ref.current
    if (!c) return
    const b = boite.clone().expandByScalar(marge)
    const centre = b.getCenter(new THREE.Vector3())
    const dim = b.getSize(new THREE.Vector3())
    const cam = camera as THREE.PerspectiveCamera
    const tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)
    const tanH = tanV * (size.width / size.height)
    const az = azimut ?? c.azimuthAngle
    const pol = polaire ?? c.polarAngle
    // Distance pour que la boîte tienne en hauteur et en largeur, vue depuis l'angle choisi.
    const largeur = Math.abs(Math.cos(az)) * dim.x + Math.abs(Math.sin(az)) * dim.z
    const profondeur = Math.abs(Math.sin(az)) * dim.x + Math.abs(Math.cos(az)) * dim.z
    const hauteur = dim.y * Math.abs(Math.sin(pol)) + profondeur * Math.abs(Math.cos(pol))
    // Le haut de la zone 3D est couvert par la barre de recherche : on cadre dans la partie libre en dessous.
    // (et le bas par la rangée des vues) : on mesure ces bandeaux et on cadre dans l'espace libre entre les deux.
    const zone = gl.domElement.getBoundingClientRect()
    const H = Math.max(zone.height, 1)
    let haut = 0, bas = 0
    document.querySelectorAll('[data-cadre-haut]').forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.height > 0 && r.top < zone.top + H / 2) haut = Math.max(haut, r.bottom - zone.top + 8)
    })
    document.querySelectorAll('[data-cadre-bas]').forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.height > 0 && r.bottom > zone.top + H / 2 && r.top < zone.bottom) bas = Math.max(bas, zone.bottom - r.top + 4)
    })
    const ft = Math.min(0.4, Math.max(0, haut / H))
    const fb = Math.min(0.25, Math.max(0, bas / H))
    const dPlan = Math.max(hauteur / 2 / (tanV * (1 - ft - fb)), largeur / 2 / tanH, 0.15) * (serre ? 1.2 : 1.08)
    const dist = dPlan + profondeur / 2
    const cible = centre.clone()
    cible.y += (ft - fb) * tanV * dPlan * Math.sin(pol)
    const pos = new THREE.Vector3().setFromSphericalCoords(dist, pol, az).add(cible)
    c.setLookAt(pos.x, pos.y, pos.z, cible.x, cible.y, cible.z, true)
  }

  useEffect(() => {
    const d = props.camera
    const c = ref.current
    if (!d || !c) return
    // Une même demande est refaite si la zone 3D change de taille juste après (ouverture de la fiche).
    // ou si elle change nettement (ouverture / fermeture du panneau des calques).
    const t = tailleVue.current
    const grosChangement = t.w > 0 && (Math.abs(size.height - t.h) / t.h > 0.15 || Math.abs(size.width - t.w) / t.w > 0.15)
    tailleVue.current = { w: size.width, h: size.height }
    if (faite.current === d.id && !grosChangement && performance.now() - debutDemande.current > 900) return
    if (faite.current !== d.id && idVu.current !== d.id) { idVu.current = d.id; debutDemande.current = performance.now() }
    if (d.type === 'global') {
      const b = boiteDe(reg.items.filter((m) => m.calque === 'squelette')) ?? new THREE.Box3(new THREE.Vector3(-0.35, 0, -0.15), new THREE.Vector3(0.35, 1.72, 0.15))
      cadrer(b, THREE.MathUtils.degToRad(d.azimut), Math.PI / 2 - 0.05, 0.03)
      faite.current = d.id
    } else if (d.type === 'vue') {
      const infos = reg.items.filter((m) => m.calque !== 'attache' && d.vue.cadrer.some((n) => {
        const [base, cote] = n.match(/^(.*)\.(l|r)$/)?.slice(1) ?? [n, '']
        return m.zname === base && (cote === '' || m.cote === cote)
      }))
      const b = boiteDe(infos)
      if (b) { cadrer(b, THREE.MathUtils.degToRad(d.vue.azimut), Math.PI / 2 - 0.15, d.vue.marge ?? 0); faite.current = d.id }
    } else {
      let infos = reg.maillagesDe(d.cle, d.cote).filter((m) => m.mesh.visible)
      if (d.attaches) {
        const zones = reg.items.filter((m) => m.calque === 'attache' && m.mesh.visible)
        if (!zones.length) return
        infos = [...infos, ...zones]
      }
      const b = boiteDe(infos)
      if (b) {
        const az = d.orienter ? orientation(d.attaches ? infos.filter((m) => m.calque === 'attache') : infos, reg.items) : null
        cadrer(b, az ?? undefined, az !== null ? Math.PI / 2 - 0.12 : undefined, d.marge ?? 0.04, true)
        faite.current = d.id
      }
    }
  }, [props.camera, ver, size.width, size.height])

  // Toucher / cliquer : un appui court sans déplacement sélectionne une structure.
  useEffect(() => {
    const el = gl.domElement
    const actifs = new Map<number, { x: number; y: number }>()
    let debut: { x: number; y: number; t: number; multi: boolean } | null = null
    const ray = new THREE.Raycaster()
    const down = (e: PointerEvent) => {
      actifs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (actifs.size === 1) debut = { x: e.clientX, y: e.clientY, t: performance.now(), multi: false }
      else if (debut) debut.multi = true
    }
    const up = (e: PointerEvent) => {
      actifs.delete(e.pointerId)
      if (!debut || actifs.size > 0) return
      const d = Math.hypot(e.clientX - debut.x, e.clientY - debut.y)
      const court = performance.now() - debut.t < 600
      const multi = debut.multi
      debut = null
      if (multi || d > 8 || !court || !propsRef.current.onToucher) return
      const r = el.getBoundingClientRect()
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      const visibles = reg.items.filter((m) => m.mesh.visible && m.calque !== 'attache')
      const opaques = visibles.filter((m) => m.materiau.opacity >= 0.5).map((m) => m.mesh)
      let hits = ray.intersectObjects(opaques, false)
      if (!hits.length) hits = ray.intersectObjects(visibles.map((m) => m.mesh), false)
      const hit = hits[0]
      if (!hit) return propsRef.current.onToucher(null)
      const info = reg.items.find((m) => m.mesh === hit.object)
      if (info) propsRef.current.onToucher({ cle: info.cle, cote: info.cote, zname: info.zname })
    }
    const cancel = (e: PointerEvent) => actifs.delete(e.pointerId)
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', cancel)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', cancel)
    }
  }, [gl, camera, reg])

  useEffect(() => {
    scene.up.copy(AXE_Y)
  }, [scene])

  return (
    <>
      <CameraControls
        ref={ref}
        makeDefault
        minDistance={0.12}
        maxDistance={6}
        dollyToCursor
        smoothTime={0.3}
        dollySpeed={0.6}
      />
      {props.fichiersActifs.map((f) => (
        <Suspense key={f} fallback={null}>
          <Fichier nom={f} registre={reg} url={props.urls[f] ?? BASE + f + '.glb'} />
        </Suspense>
      ))}
    </>
  )
}

export default function Scene(props: SceneProps) {
  const [reg] = useState(() => new Registre())
  const urls = useUrls()
  if (import.meta.env.DEV) (window as unknown as { __reg: Registre }).__reg = reg
  // Un fichier est chargé dès qu'un de ses calques est visible, puis gardé en mémoire.
  const [charges, setCharges] = useState<string[]>(['squelette'])
  useEffect(() => {
    const voulus = FICHIERS.filter((f) => f.calques.some((c) => props.calques[c]?.visible)).map((f) => f.nom)
    if (props.attaches) voulus.push('insertions')
    if (props.surbrillances?.length || props.isole) {
      for (const s of [...(props.surbrillances ?? []), ...(props.isole ? [props.isole] : [])]) {
        const st = structuresParId.get(s.cle)
        const f = st && FICHIERS.find((x) => x.calques.includes(st.systeme))
        if (f) voulus.push(f.nom)
      }
    }
    setCharges((c) => (voulus.every((v) => c.includes(v)) ? c : Array.from(new Set([...c, ...voulus]))))
  }, [props.calques, props.attaches, props.surbrillances, props.isole])

  const [, rafraichir] = useState(0)
  useEffect(() => reg.abonner(() => rafraichir((n) => n + 1)), [reg])
  const enChargement = charges.some((f) => !reg.fichiers.has(f))
  return (
    <Garde3D>
    <div className="relative h-full w-full">
    {enChargement && (
      <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-center">
        <p className="flex items-center gap-3 rounded-2xl bg-slate-900/90 px-4 py-3 text-sm text-slate-200 shadow-lg">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
          Chargement du corps 3D…
        </p>
      </div>
    )}
    <Canvas
      className="touch-none"
      dpr={[1, 2]}
      camera={{ position: [0, 1.0, 3.3], fov: 35, near: 0.02, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ camera }) => camera.lookAt(0, 0.9, 0)}
    >
      <hemisphereLight args={['#ffffff', '#3a3f55', 1.1]} />
      <directionalLight position={[1.5, 3, 3]} intensity={1.6} />
      <directionalLight position={[-2, 2, -3]} intensity={0.8} />
      <directionalLight position={[0, -1, 2]} intensity={0.25} />
      {urls && <Controleur {...props} fichiersActifs={charges} reg={reg} urls={urls} />}
    </Canvas>
    </div>
    </Garde3D>
  )
}
