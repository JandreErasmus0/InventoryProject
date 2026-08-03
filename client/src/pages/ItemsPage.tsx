import { useMemo, useState } from 'react'
import { api, type Item, type ItemInput } from '../api'
import { can, useAuth } from '../auth'
import { isLowStock, useItems } from '../items-context'
import { IconSearch, IconPlus } from '../icons'

const emptyForm: ItemInput = {
  name: '',
  unit: 'each',
  quantityInStock: 0,
  reorderLevel: null,
  notes: null,
}

const PAGE_SIZE = 10

export default function ItemsPage() {
  const { user } = useAuth()
  const perms = can(user?.role)
  const { items, loading, refresh, lowStock } = useItems()

  const [query, setQuery] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [page, setPage] = useState(1)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ItemInput>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((i) => {
      if (lowOnly && !isLowStock(i)) return false
      if (!q) return true
      return (
        i.name.toLowerCase().includes(q) ||
        i.unit.toLowerCase().includes(q) ||
        (i.notes?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [items, query, lowOnly])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  function resetPaging() {
    setPage(1)
  }

  function openAdd() {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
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
    setError('')
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setError('')
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError('Name is required.')
    try {
      if (editingId != null) await api.updateItem(editingId, form)
      else await api.createItem(form)
      closeForm()
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function remove(item: Item) {
    if (!confirm(`Delete "${item.name}"?`)) return
    setError('')
    try {
      await api.deleteItem(item.id)
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function saveStock(item: Item, value: number) {
    setError('')
    try {
      await api.updateStock(item.id, value)
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <div className="stats">
        <div className="stat">
          <div className="label">Total items</div>
          <div className="value">{items.length}</div>
        </div>
        <div className={`stat ${lowStock.length ? 'warn' : ''}`}>
          <div className="label">Needs reorder</div>
          <div className="value">{lowStock.length}</div>
        </div>
      </div>

      {(showForm && perms.manageItems) && (
        <div className="card">
          <div className="card-head">
            <h2>{editingId != null ? 'Edit item' : 'Add stock item'}</h2>
            <button className="ghost" onClick={closeForm}>Cancel</button>
          </div>
          <form onSubmit={submit}>
            <div className="row">
              <div className="grow2">
                <label>Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Steel Plate" />
              </div>
              <div className="shrink" style={{ flexBasis: 110 }}>
                <label>Unit</label>
                <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="each" />
              </div>
            </div>
            <div className="row" style={{ marginTop: '0.7rem' }}>
              <div>
                <label>In stock</label>
                <input type="number" step="any" value={form.quantityInStock}
                  onChange={(e) => setForm({ ...form, quantityInStock: Number(e.target.value) })} />
              </div>
              <div>
                <label>Reorder level (optional)</label>
                <input type="number" step="any" value={form.reorderLevel ?? ''}
                  onChange={(e) => setForm({ ...form, reorderLevel: e.target.value === '' ? null : Number(e.target.value) })} />
              </div>
            </div>
            <div style={{ marginTop: '0.7rem' }}>
              <label>Notes (optional)</label>
              <input value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
            </div>
            {error && <p className="error">{error}</p>}
            <div className="actions" style={{ marginTop: '0.9rem' }}>
              <button type="submit" className="primary">{editingId != null ? 'Save changes' : 'Add item'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <div className="search">
            <IconSearch size={16} />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); resetPaging() }}
              placeholder="Search items…"
              aria-label="Search items"
            />
          </div>
          <button
            className={`chip-toggle ${lowOnly ? 'on' : ''}`}
            onClick={() => { setLowOnly((v) => !v); resetPaging() }}
          >
            Low stock only
          </button>
          {perms.manageItems && (
            <button className="primary" onClick={openAdd}>
              <IconPlus size={16} /> <span style={{ marginLeft: 4 }}>Add item</span>
            </button>
          )}
        </div>

        {error && !showForm && <p className="error">{error}</p>}

        {loading ? (
          <div className="empty">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            {items.length === 0 ? 'No items yet.' : 'No items match your search.'}
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="num">In stock</th>
                    <th className="num">Reorder at</th>
                    <th>Status</th>
                    {(perms.manageItems || perms.updateStock) && <th style={{ textAlign: 'right' }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((item) => {
                    const low = isLowStock(item)
                    return (
                      <tr key={item.id} className={low ? 'low' : ''}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{item.name}</div>
                          {item.notes && <div className="meta">{item.notes}</div>}
                        </td>
                        <td className="num">{item.quantityInStock} {item.unit}</td>
                        <td className="num">{item.reorderLevel ?? '—'}</td>
                        <td>
                          {low
                            ? <span className="pill low">Reorder</span>
                            : <span className="pill ok">OK</span>}
                        </td>
                        {(perms.manageItems || perms.updateStock) && (
                          <td>
                            {perms.manageItems ? (
                              <div className="actions" style={{ justifyContent: 'flex-end' }}>
                                <button onClick={() => startEdit(item)}>Edit</button>
                                <button className="danger" onClick={() => remove(item)}>Delete</button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <StockEditor item={item} onSave={saveStock} />
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <Pager
              page={currentPage}
              totalPages={totalPages}
              total={filtered.length}
              onPage={setPage}
            />
          </>
        )}
      </div>
    </>
  )
}

function StockEditor({ item, onSave }: { item: Item; onSave: (item: Item, value: number) => void }) {
  const [value, setValue] = useState(item.quantityInStock)
  const dirty = value !== item.quantityInStock
  return (
    <div className="stock-editor">
      <input type="number" step="any" value={value}
        onChange={(e) => setValue(Number(e.target.value))} aria-label={`Stock for ${item.name}`} />
      <button className="primary" disabled={!dirty} onClick={() => onSave(item, value)}>Update</button>
    </div>
  )
}

function Pager({ page, totalPages, total, onPage }: { page: number; totalPages: number; total: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) {
    return <div className="pager"><span className="info">{total} item{total === 1 ? '' : 's'}</span></div>
  }
  // Compact window of page numbers around the current page.
  const pages: number[] = []
  const from = Math.max(1, page - 2)
  const to = Math.min(totalPages, from + 4)
  for (let p = Math.max(1, to - 4); p <= to; p++) pages.push(p)

  return (
    <div className="pager">
      <span className="info">Page {page} of {totalPages} · {total} items</span>
      <div className="controls">
        <button disabled={page === 1} onClick={() => onPage(page - 1)}>Prev</button>
        {pages.map((p) => (
          <button key={p} className={p === page ? 'active' : ''} onClick={() => onPage(p)}>{p}</button>
        ))}
        <button disabled={page === totalPages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  )
}
