import { useState } from 'react'
import './App.css'
import ItemsPage from './pages/ItemsPage'
import RecipesPage from './pages/RecipesPage'
import PlannerPage from './pages/PlannerPage'
import UsersPage from './pages/UsersPage'
import LoginPage from './pages/LoginPage'
import { can, useAuth } from './auth'

type Tab = 'planner' | 'recipes' | 'items' | 'users'

function App() {
  const { user, loading, logout } = useAuth()
  const [tab, setTab] = useState<Tab>('planner')
  const [, setVersion] = useState(0)
  const refresh = () => setVersion((v) => v + 1)

  if (loading) {
    return <div className="app-loading">Loading…</div>
  }

  if (!user) {
    return <LoginPage />
  }

  const perms = can(user.role)

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div>
            <h1>Inventory &amp; Build Planner</h1>
            <p>Track stock, define recipes, and see what you can build or need to order.</p>
          </div>
          <div className="user-box">
            <div className="user-name">{user.displayName}</div>
            <div className="meta">
              <span className="pill role">{user.role}</span>
            </div>
            <button onClick={logout}>Sign out</button>
          </div>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === 'planner' ? 'active' : ''} onClick={() => setTab('planner')}>
          Build planner
        </button>
        <button className={tab === 'recipes' ? 'active' : ''} onClick={() => setTab('recipes')}>
          Recipes
        </button>
        <button className={tab === 'items' ? 'active' : ''} onClick={() => setTab('items')}>
          Inventory
        </button>
        {perms.manageUsers && (
          <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>
            Users
          </button>
        )}
      </nav>

      <main>
        {tab === 'planner' && <PlannerPage />}
        {tab === 'recipes' && <RecipesPage onChanged={refresh} />}
        {tab === 'items' && <ItemsPage onChanged={refresh} />}
        {tab === 'users' && perms.manageUsers && <UsersPage />}
      </main>
    </>
  )
}

export default App
