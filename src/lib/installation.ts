/** Aide à l'installation du site comme application sur l'écran d'accueil. */
export const ADRESSE_SITE = 'https://stve2a.github.io/anatomie-cqp/'

const ua = navigator.userAgent
export const estIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const estAndroid = /Android/i.test(ua)
export const dansUnCadre = (() => { try { return window.self !== window.top } catch { return true } })()
export const dejaInstalle =
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true

/** Texte expliquant comment installer, selon l'appareil. */
export function explicationInstallation(): string {
  if (dansUnCadre) {
    return `Pour l'avoir comme une vraie application sur votre écran d'accueil, ouvrez le site à son adresse directe : ${ADRESSE_SITE} (dans Safari sur iPhone, dans Chrome sur Android), puis suivez la page « À propos ».`
  }
  if (estIOS) return 'Sur iPhone, dans Safari : touchez le bouton Partager (le carré avec une flèche vers le haut), puis « Sur l\'écran d\'accueil », puis « Ajouter ». Une icône « Anatomie CQP » apparaît, qui s\'ouvre en plein écran.'
  if (estAndroid) return 'Sur Android, dans Chrome : touchez le menu ⋮ en haut à droite, puis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ». Une icône « Anatomie CQP » apparaît, qui s\'ouvre en plein écran.'
  return 'Sur ordinateur, dans Chrome ou Edge : cliquez sur l\'icône d\'installation à droite de la barre d\'adresse. Sur téléphone, ouvrez ce même site et ajoutez-le à l\'écran d\'accueil depuis le menu du navigateur.'
}

// Sur Android/Chrome, le navigateur peut proposer l'installation directement : on garde l'événement.
interface EvenementInstallation extends Event { prompt: () => Promise<void> }
let invite: EvenementInstallation | null = null
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e as EvenementInstallation })
export const installationDirectePossible = () => invite !== null
export async function installerDirectement() {
  if (!invite) return false
  await invite.prompt()
  invite = null
  return true
}
