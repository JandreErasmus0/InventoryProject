import { useEffect, useState } from 'react'
import { api, type Item, type Recipe, type RecipeInput } from '../api'
import { can, useAuth } from '../auth'

interface ComponentDraft {
  itemId: number | ''
  quantityRequired: number
}

const emptyDraft: { name: string; description: string; outputQuantity: number; components: ComponentDraft[] } = {
  name: '',
  description: '',
  outputQuantity: 1,
  components: [{ itemId: '', quantityRequired: 1 }],
}

export default function RecipesPage({ onChanged }: { onChanged?: () => void }) {
  const { user } = useAuth()
  const perms = can(user?.role)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [draft, setDraft] = useState(emptyDraft)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const [r, i] = await Promise.all([api.listRecipes(), api.listItems()])
      setRecipes(r)
      setItems(i)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function setComponent(idx: number, patch: Partial<ComponentDraft>) {
    setDraft((d) => ({
      ...d,
      components: d.components.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }))
  }

  function addComponentRow() {
    setDraft((d) => ({ ...d, components: [...d.components, { itemId: '', quantityRequired: 1 }] }))
  }

  function removeComponentRow(idx: number) {
    setDraft((d) => ({ ...d, components: d.components.filter((_, i) => i !== idx) }))
  }

  function resetForm() {
    setDraft(emptyDraft)
    setEditingId(null)
    setError('')
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const components = draft.components.filter((c) => c.itemId !== '')
    if (!draft.name.trim()) return setError('Recipe name is required.')
    if (components.length === 0) return setError('Add at least one component.')

    const input: RecipeInput = {
      name: draft.name.trim(),
      description: draft.description || null,
      outputQuantity: draft.outputQuantity > 0 ? draft.outputQuantity : 1,
      components: components.map((c) => ({
        itemId: Number(c.itemId),
        quantityRequired: c.quantityRequired,
      })),
    }

    try {
      if (editingId != null) await api.updateRecipe(editingId, input)
      else await api.createRecipe(input)
      resetForm()
      await load()
      onChanged?.()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function startEdit(r: Recipe) {
    setEditingId(r.id)
    setDraft({
      name: r.name,
      description: r.description ?? '',
      outputQuantity: r.outputQuantity,
      components: r.components.map((c) => ({ itemId: c.itemId, quantityRequired: c.quantityRequired })),
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function remove(r: Recipe) {
    if (!confirm(`Delete recipe "${r.name}"?`)) return
    try {
      await api.deleteRecipe(r.id)
      await load()
      onChanged?.()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      {perms.manageRecipes && (
      <div className="card">
        <h2>{editingId != null ? 'Edit recipe' : 'Add recipe'}</h2>
        {items.length === 0 ? (
          <p className="muted">Add some stock items first, then build recipes from them.</p>
        ) : (
          <form onSubmit={submit}>
            <div className="row">
              <div className="grow2">
                <label>Recipe name</label>
                <input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. 1100L Diesel Cart"
                />
              </div>
              <div className="shrink" style={{ flexBasis: 130 }}>
                <label>Units per build</label>
                <input
                  type="number"
                  step="any"
                  value={draft.outputQuantity}
                  onChange={(e) => setDraft({ ...draft, outputQuantity: Number(e.target.value) })}
                />
              </div>
            </div>
            <div style={{ marginTop: '0.6rem' }}>
              <label>Description (optional)</label>
              <input
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </div>

            <h3 style={{ marginTop: '1rem' }}>Components</h3>
            {draft.components.map((c, idx) => (
              <div className="component-row" key={idx}>
                <select
                  value={c.itemId}
                  onChange={(e) => setComponent(idx, { itemId: e.target.value === '' ? '' : Number(e.target.value) })}
                >
                  <option value="">Select item…</option>
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name} ({it.unit})
                    </option>
                  ))}
                </select>
                <input
                  className="qty"
                  type="number"
                  step="any"
                  value={c.quantityRequired}
                  onChange={(e) => setComponent(idx, { quantityRequired: Number(e.target.value) })}
                />
                <button
                  type="button"
                  className="danger"
                  onClick={() => removeComponentRow(idx)}
                  disabled={draft.components.length === 1}
                  title="Remove"
                >
                  ✕
                </button>
              </div>
            ))}
            <button type="button" onClick={addComponentRow}>
              + Add component
            </button>

            {error && <p className="error">{error}</p>}
            <div className="actions" style={{ marginTop: '0.75rem' }}>
              <button type="submit" className="primary">
                {editingId != null ? 'Save changes' : 'Add recipe'}
              </button>
              {editingId != null && (
                <button type="button" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}
      </div>
      )}

      <div className="card">
        <h2>Recipes ({recipes.length})</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : recipes.length === 0 ? (
          <p className="muted">No recipes yet.</p>
        ) : (
          recipes.map((r) => (
            <div className="list-item" key={r.id}>
              <div>
                <div>
                  <strong>{r.name}</strong>
                  {r.outputQuantity !== 1 && <span className="meta"> · makes {r.outputQuantity} per build</span>}
                </div>
                <div className="meta">
                  {r.components
                    .map((c) => `${c.quantityRequired}× ${c.item?.name ?? `#${c.itemId}`}`)
                    .join(', ')}
                </div>
              </div>
              {perms.manageRecipes && (
                <div className="actions">
                  <button onClick={() => startEdit(r)}>Edit</button>
                  <button className="danger" onClick={() => remove(r)}>
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </>
  )
}
