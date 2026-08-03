import { useState } from 'react'
import './App.css'
import ItemsPage from './pages/ItemsPage'
import RecipesPage from './pages/RecipesPage'
import PlannerPage from './pages/PlannerPage'

type Tab = 'planner' | 'recipes' | 'items'

function App() {
  const [tab, setTab] = useState<Tab>('planner')
  // Bump to force pages to reload after cross-cutting changes.
  const [, setVersion] = useState(0)
  const refresh = () => setVersion((v) => v + 1)

  return (
    <>
      <header className="app-header">
        <h1>Inventory &amp; Build Planner</h1>
        <p>Track stock, define recipes, and see what you can build or need to order.</p>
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
      </nav>

      <main>
        {tab === 'planner' && <PlannerPage />}
        {tab === 'recipes' && <RecipesPage onChanged={refresh} />}
        {tab === 'items' && <ItemsPage onChanged={refresh} />}
      </main>
    </>
  )
}

export default App
