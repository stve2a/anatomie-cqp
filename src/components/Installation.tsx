import { useState } from 'react'
import { ADRESSE_SITE, dansUnCadre, dejaInstalle, explicationInstallation, installationDirectePossible, installerDirectement } from '../lib/installation'

export default function Installation() {
  const [direct, setDirect] = useState(installationDirectePossible)
  return (
    <section className="space-y-2 rounded-2xl bg-slate-900 p-4">
      <h2 className="text-lg font-semibold text-white">📱 Installer sur l'écran d'accueil</h2>
      {dejaInstalle ? <p>C'est fait : vous utilisez déjà le site comme une application.</p> : <p>{explicationInstallation()}</p>}
      {dansUnCadre && <a href={ADRESSE_SITE} target="_blank" rel="noreferrer" className="inline-block text-cyan-300 underline">Ouvrir l'adresse directe du site</a>}
      {!dejaInstalle && direct && (
        <button type="button" onClick={async () => { await installerDirectement(); setDirect(false) }} className="min-h-12 w-full rounded-2xl bg-cyan-500 px-5 font-semibold text-slate-950">
          Installer l'application
        </button>
      )}
    </section>
  )
}
