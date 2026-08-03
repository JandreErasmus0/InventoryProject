import { useState } from 'react'
import './App.css'
import ItemsPage from './pages/ItemsPage'
import RecipesPage from './pages/RecipesPage'
import PlannerPage from './pages/PlannerPage'
import UsersPage from './pages/UsersPage'
import LoginPage from './pages/LoginPage'
import NotificationBell from './components/NotificationBell'
import { can, useAuth } from './auth'
import { ItemsProvider } from './items-context'
import { useTheme } from './theme'
import { IconBox, IconSun, IconMoon, IconLogout } from './icons'

type Tab = 'planner' | 'recipes' | 'items' | 'users'

export default function App() {
  const { user, loading } = useAuth()

  if (loading) return <div className="app-loading">Loading…</div>
  if (!user) return <LoginPage />

  // Wrap the authenticated app so the notification bell and inventory share data.
  return (
    <ItemsProvider>
      <AuthedApp />
    </ItemsProvider>
  )
}

function AuthedApp() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const [tab, setTab] = useState<Tab>('planner')
  const [menuOpen, setMenuOpen] = useState(false)
  const perms = can(user!.role)
  const initials = user!.displayName.trim().slice(0, 1).toUpperCase() || 'U'

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark"><IconBox size={19} /></div>
            <div>
              <div className="brand-title">Inventory &amp; Build Planner</div>
              <div className="brand-sub">Workshop stock &amp; recipes</div>
            </div>
          </div>

          <div className="topbar-actions">
            <NotificationBell onView={() => setTab('items')} />
            <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
              {theme === 'dark' ? <IconSun /> : <IconMoon />}
            </button>
            <div className="menu">
              <button className="user-chip" onClick={() => setMenuOpen((o) => !o)}>
                <span className="u-name">{user!.displayName}</span>
                <span className="avatar">{initials}</span>
              </button>
              {menuOpen && (
                <>
                  <div className="popover-backdrop" onClick={() => setMenuOpen(false)} />
                  <div className="menu-panel">
                    <div className="mhead">
                      <div style={{ fontWeight: 600 }}>{user!.displayName}</div>
                      <div className="meta">{user!.email}</div>
                      <div style={{ marginTop: '0.4rem' }}><span className="pill role">{user!.role}</span></div>
                    </div>
                    <button onClick={logout}><IconLogout size={16} /> <span style={{ marginLeft: 6 }}>Sign out</span></button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === 'planner' ? 'active' : ''} onClick={() => setTab('planner')}>Build planner</button>
        <button className={tab === 'recipes' ? 'active' : ''} onClick={() => setTab('recipes')}>Recipes</button>
        <button className={tab === 'items' ? 'active' : ''} onClick={() => setTab('items')}>Inventory</button>
        {perms.manageUsers && (
          <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Users</button>
        )}
      </nav>

      <main>
        {tab === 'planner' && <PlannerPage />}
        {tab === 'recipes' && <RecipesPage />}
        {tab === 'items' && <ItemsPage />}
        {tab === 'users' && perms.manageUsers && <UsersPage />}
      </main>
    </>
  )
}
