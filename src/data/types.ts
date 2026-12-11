/**
 * Types des données anatomiques.
 * Les fichiers JSON de ce dossier sont le contenu de l'application :
 * on peut les corriger ou les compléter sans toucher au code.
 *
 * Champ "modele3d" : noms anglais des objets du modèle Z-Anatomy qui composent la structure.
 * Le caractère * remplace n'importe quel texte (ex. "Vertebra T*").
 */

export type Calque =
  | 'peau'
  | 'muscles_superficiels'
  | 'muscles_profonds'
  | 'squelette'
  | 'articulations'
  | 'organes'
  | 'cardio'
  | 'respiratoire'
  | 'nerveux'

export type Theme = 'os' | 'muscles' | 'articulations' | 'physiologie' | 'nutrition' | 'securite' | 'reglementation' | 'pedagogie' | 'entrainement' | 'metier'

export interface BaseStructure {
  id: string
  nom: string
  latin: string
  systeme: Calque
  regions: string[]
  bilateral?: boolean
  description?: string
  modele3d: string[]
  couleur?: string
}

export interface Muscle extends BaseStructure {
  type: 'muscle'
  origine: string
  insertion: string
  action: string
  innervation?: string
  exercices: string[]
}

export interface Os extends BaseStructure {
  type: 'os'
  typeOs: string
  articulations: string[]
}

export interface Articulation extends BaseStructure {
  type: 'articulation'
  typeArticulation: string
  mouvements: string[]
  osImpliques: string[]
}

export interface Organe extends BaseStructure {
  type: 'organe'
  role: string
  effort: string
}

export type Structure = Muscle | Os | Articulation | Organe

export interface QuestionQCM {
  id: string
  theme: Theme
  sujet: string
  question: string
  choix: string[]
  reponse: number
  explication: string
}

export interface CalqueDef {
  id: Calque
  nom: string
  couleur: string
  visible: boolean
  opacite: number
}

export interface VueRegion {
  id: string
  nom: string
  /** Objets du modèle à cadrer, avec le côté (.l / .r) si besoin. */
  cadrer: string[]
  /** Angle horizontal de la caméra en degrés : 0 = face, 180 = dos. */
  azimut: number
  /** Marge autour de la zone, en mètres. */
  marge?: number
}
