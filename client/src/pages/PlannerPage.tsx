import { useEffect, useState } from 'react'
import { api, type BuildPlan, type Recipe } from '../api'

export default function PlannerPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [recipeId, setRecipeId] = useState<number | ''>('')
  const [quantity, setQuantity] = useState(1)
  const [plan, setPlan] = useState<BuildPlan | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listRecipes().then(setRecipes).catch((e) => setError((e as Error).message))
  }, [])

  async function run(e?: React.FormEvent) {
    e?.preventDefault()
    setError('')
    setPlan(null)
    if (recipeId === '') return setError('Pick a recipe.')
    if (quantity <= 0) return setError('Quantity must be greater than 0.')
    try {
      setPlan(await api.plan(Number(recipeId), quantity))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const toOrder = plan?.components.filter((c) => c.shortfall > 0) ?? []

  return (
    <>
      <div className="card">
        <h2>Build planner</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Pick a recipe and how many you want to make. See how many you can build now and what to order.
        </p>
        {recipes.length === 0 ? (
          <p className="muted">No recipes yet — add one first.</p>
        ) : (
          <form onSubmit={run}>
            <div className="row">
              <div className="grow2">
                <label>Recipe</label>
                <select value={recipeId} onChange={(e) => setRecipeId(e.target.value === '' ? '' : Number(e.target.value))}>
                  <option value="">Select recipe…</option>
                  {recipes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="shrink" style={{ flexBasis: 120 }}>
                <label>Quantity to make</label>
                <input type="number" step="any" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
              </div>
            </div>
            {error && <p className="error">{error}</p>}
            <div className="actions" style={{ marginTop: '0.75rem' }}>
              <button type="submit" className="primary">
                Check
              </button>
            </div>
          </form>
        )}
      </div>

      {plan && (
        <div className="card">
          <h2>{plan.recipeName}</h2>
          <div className="muted">Max you can build right now</div>
          <div className="big-result">{plan.maxBuildableNow}</div>

          {plan.canBuildRequested ? (
            <div className="banner ok">
              ✓ You have enough stock to make {plan.requestedQuantity}.
            </div>
          ) : (
            <div className="banner short">
              ✗ Not enough stock to make {plan.requestedQuantity}. Order the shortfall below.
            </div>
          )}

          <h3 style={{ marginTop: '1rem' }}>Components for {plan.requestedQuantity}</h3>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="num">Needed</th>
                  <th className="num">In stock</th>
                  <th className="num">To order</th>
                </tr>
              </thead>
              <tbody>
                {plan.components.map((c) => (
                  <tr key={c.itemId} className={c.shortfall > 0 ? 'short' : ''}>
                    <td>{c.itemName}</td>
                    <td className="num">
                      {c.totalRequired} {c.unit}
                    </td>
                    <td className="num">{c.inStock}</td>
                    <td className="num">
                      {c.shortfall > 0 ? <span className="short-text">{c.shortfall}</span> : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {toOrder.length > 0 && (
            <>
              <h3 style={{ marginTop: '1rem' }}>Shopping list</h3>
              <ul>
                {toOrder.map((c) => (
                  <li key={c.itemId}>
                    <strong>{c.shortfall}</strong> {c.unit} of {c.itemName}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </>
  )
}
