import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'

// B's work page (task B1): /dev/story or ?dev=story. Routing proper stays in App.tsx (C).
const DevPage = lazy(() => import('./story/DevPage').then((m) => ({ default: m.DevPage })))
const isDevPage = location.pathname.startsWith('/dev/') || new URLSearchParams(location.search).has('dev')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isDevPage ? <Suspense><DevPage /></Suspense> : <App />}
  </StrictMode>,
)
