import { useEffect, useState } from 'react'
import { api, type Item, type ItemInput } from '../api'

const emptyForm: ItemInput = {
  name: '',
  unit: 'each',
  quantityInStock: 0,
  reorderLevel: null,
  notes: null,
}

export default function ItemsPage({ onChanged }: { onChanged?: () => void }) {
  const [items, setItems] = useState<Item[]>([])
  const [form, setForm] = useState<ItemInput>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      setItems(await api.listItems())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) {
      setError('Name is required.')
      return
    }
    try {
      if (editingId != null) {
        await api.updateItem(editingId, form)
      } else {
        await api.createItem(form)
      }
      setForm(emptyForm)
      setEditingId(null)
      await load()
      onChanged?.()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function startEdit(item: Item) {
    setEditingId(item.id)
    setForm({
      name: item.name,
      unit: item.unit,
      quantityInStock: item.quantityInStock,
      reorderLevel: item.reorderLevel,
      notes: item.notes,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function remove(item: Item) {
    if (!confirm(`Delete "${item.name}"?`)) return
    setError('')
    try {
      await api.deleteItem(item.id)
      await load()
      onChanged?.()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <div className="card">
        <h2>{editingId != null ? 'Edit item' : 'Add stock item'}</h2>
        <form onSubmit={submit}>
          <div className="row">
            <div className="grow2">
              <label>Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Steel Plate"
              />
            </div>
            <div className="shrink" style={{ flexBasis: 100 }}>
              <label>Unit</label>
              <input
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="each"
              />
            </div>
          </div>
          <div className="row" style={{ marginTop: '0.6rem' }}>
            <div>
              <label>In stock</label>
              <input
                type="number"
                step="any"
                value={form.quantityInStock}
                onChange={(e) => setForm({ ...form, quantityInStock: Number(e.target.value) })}
              />
            </div>
            <div>
              <label>Reorder level (optional)</label>
              <input
                type="number"
                step="any"
                value={form.reorderLevel ?? ''}
                onChange={(e) =>
                  setForm({ ...form, reorderLevel: e.target.value === '' ? null : Number(e.target.value) })
                }
              />
            </div>
          </div>
          <div style={{ marginTop: '0.6rem' }}>
            <label>Notes (optional)</label>
            <input
              value={form.notes ?? ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value || null })}
            />
          </div>
          {error && <p className="error">{error}</p>}
          <div className="actions" style={{ marginTop: '0.75rem' }}>
            <button type="submit" className="primary">
              {editingId != null ? 'Save changes' : 'Add item'}
            </button>
            {editingId != null && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null)
                  setForm(emptyForm)
                  setError('')
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <h2>Inventory ({items.length})</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : items.length === 0 ? (
          <p className="muted">No items yet. Add your first stock item above.</p>
        ) : (
          items.map((item) => {
            const low = item.reorderLevel != null && item.quantityInStock <= item.reorderLevel
            return (
              <div className="list-item" key={item.id}>
                <div>
                  <div>
                    <strong>{item.name}</strong>{' '}
                    {low && <span className="pill low">Low</span>}
                  </div>
                  <div className="meta">
                    {item.quantityInStock} {item.unit} in stock
                    {item.reorderLevel != null && ` · reorder at ${item.reorderLevel}`}
                    {item.notes && ` · ${item.notes}`}
                  </div>
                </div>
                <div className="actions">
                  <button onClick={() => startEdit(item)}>Edit</button>
                  <button className="danger" onClick={() => remove(item)}>
                    Delete
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </>
  )
}
