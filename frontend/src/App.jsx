import { lazy, Suspense, useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './styles/base.css'

const DashboardPage = lazy(() => import('./features/dashboard/pages/DashboardPage.jsx'))
const CalculatorPage = lazy(() => import('./features/calculator/pages/CalculatorPage.jsx'))
const DeveloperPage = lazy(() => import('./features/dashboard/pages/DeveloperPage.jsx'))

function DropLogo() {
  return (
    <svg className="app-logo" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 3C11.8 9.1 7 14.7 7 21a9 9 0 0 0 18 0c0-6.3-4.8-11.9-9-18Z" fill="currentColor" />
      <path d="M11 21.5c.7 3 2.8 4.5 5.8 4.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function AppHeader() {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <NavLink className="brand" to="/" aria-label="Hydro-Cycling Monitor dashboard">
          <DropLogo />
          <span>Hydro-Cycling Monitor</span>
        </NavLink>
        <nav className="main-nav" aria-label="Primary navigation">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/calculator">Calculator</NavLink>
        </nav>
      </div>
    </header>
  )
}

function PageTitle() {
  const location = useLocation()
  useEffect(() => {
    document.title = location.pathname === '/calculator'
      ? 'Calculator – Hydro-Cycling Monitor'
      : location.pathname === '/dev'
        ? 'Developer diagnostics – Hydro-Cycling Monitor'
        : 'Dashboard – Hydro-Cycling Monitor'
  }, [location.pathname])
  return null
}

function DashboardPlaceholder() {
  return <DashboardPage />
}

function PageLoading() {
  return (
    <main className="content" aria-busy="true">
      <div className="card"><div className="skeleton" /></div>
    </main>
  )
}

function NotFound() {
  return (
    <main className="content">
      <div className="error-state">
        <h1>Page not found</h1>
        <p>The page you requested does not exist.</p>
        <NavLink className="button button--primary" to="/">Back to dashboard</NavLink>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <>
      <PageTitle />
      <AppHeader />
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<DashboardPlaceholder />} />
          <Route path="/calculator" element={<CalculatorPage />} />
          <Route path="/dev" element={<DeveloperPage />} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
