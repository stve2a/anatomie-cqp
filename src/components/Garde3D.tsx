import { Component, type ReactNode } from 'react'

/** Affiche un message si la 3D (WebGL) ne peut pas démarrer, au lieu d'une page blanche. */
export default class Garde3D extends Component<{ children: ReactNode }, { erreur: boolean }> {
  state = { erreur: false }
  static getDerivedStateFromError() {
    return { erreur: true }
  }
  render() {
    if (!this.state.erreur) return this.props.children
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div className="max-w-sm space-y-2">
          <p className="text-lg font-semibold text-white">La vue 3D ne peut pas s'afficher ici</p>
          <p className="text-slate-400">Votre navigateur n'a pas accès à la 3D (WebGL). Essayez avec Chrome ou Safari à jour. Les QCM et les flashcards restent disponibles.</p>
        </div>
      </div>
    )
  }
}
