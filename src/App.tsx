import { lazy, Suspense, useEffect, useState } from 'react'
import Atlas from './pages/Atlas'

const Revision = lazy(() => import('./pages/Revision'))
const Examen = lazy(() => import('./pages/Examen'))
const Progression = lazy(() => import('./pages/Progression'))
const APropos = lazy(() => import('./pages/APropos'))
const Stats = lazy(() => import('./pages/Stats'))

const PAGES = [
  { id: 'atlas', nom: 'Atlas 3D', icone: 'M12 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 10h12M12 10v6M8 22l4-6 4 6' },
  { id: 'revision', nom: 'Révision', icone: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM8 7h8M8 11h6' },
  { id: 'examen', nom: 'Examen', icone: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9' },
  { id: 'progression', nom: 'Progrès', icone: 'M3 3v18h18M7 15l4-4 3 3 5-6' },
  { id: 'a-propos', nom: 'À propos', icone: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01' },
] as const
type Page = (typeof PAGES)[number]['id']

function pageCourante(): Page {
  const h = location.hash.replace('#', '')
  return (PAGES.find((p) => p.id === h)?.id ?? 'atlas') as Page
}

export default function App() {
  const [page, setPage] = useState<Page>(pageCourante)
  useEffect(() => {
    const f = () => setPage(pageCourante())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  const aller = (p: Page) => {
    setPage(p)
    try { history.replaceState(null, '', '#' + p) } catch { location.hash = p }
  }
  if (location.hash === '#stats') {
    return (
      <div className="h-dvh bg-slate-950 pt-[env(safe-area-inset-top)] text-slate-100">
        <Suspense fallback={<p className="p-6 text-slate-400">Chargement…</p>}><Stats /></Suspense>
      </div>
    )
  }
  return (
    <div className="flex h-dvh flex-col bg-slate-950 pt-[env(safe-area-inset-top)] text-slate-100 md:flex-col-reverse">
      <main className="relative min-h-0 flex-1">
        {page === 'atlas' && <Atlas />}
        <Suspense fallback={<p className="p-6 text-slate-400">Chargement…</p>}>
          {page === 'revision' && <Revision />}
          {page === 'examen' && <Examen />}
          {page === 'progression' && <Progression />}
          {page === 'a-propos' && <APropos />}
        </Suspense>
      </main>
      <nav data-tuto="nav" className="safe-bottom z-40 border-t border-slate-800 bg-slate-950 md:border-b md:border-t-0">
        <ul className="mx-auto flex max-w-3xl">
          {PAGES.map((p) => (
            <li key={p.id} className="flex-1">
              <button
                type="button"
                onClick={() => aller(p.id)}
                aria-current={page === p.id ? 'page' : undefined}
                className={`flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium md:h-14 md:flex-row md:gap-2 md:text-sm ${page === p.id ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={p.icone} />
                </svg>
                {p.nom}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
