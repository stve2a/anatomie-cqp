import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { compterVisite } from './lib/compteur'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Installation en application (PWA) : seulement quand le site est ouvert directement, pas dans un cadre.
if ('serviceWorker' in navigator && import.meta.env.PROD && window.top === window.self) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {})
}

compterVisite()
