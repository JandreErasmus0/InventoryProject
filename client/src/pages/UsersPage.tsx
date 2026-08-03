import { useEffect, useState } from 'react'
import { api, type Role, type UserDto } from '../api'
import { useAuth } from '../auth'

const roles: Role[] = ['Viewer', 'Staff', 'Admin']

const emptyForm = { email: '', username: '', displayName: '', password: '', role: 'Viewer' as Role }

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<UserDto[]>([])
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      setUsers(await api.listUsers())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.email.trim() && !form.username.trim()) {
      setError('Provide an email or a username.')
      return
    }
    try {
      await api.createUser({
        email: form.email.trim() || null,
        username: form.username.trim() || null,
        displayName: form.displayName.trim(),
        password: form.password,
        role: form.role,
      })
      setForm(emptyForm)
      await load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function changeRole(u: UserDto, role: Role) {
    setError('')
    try {
      await api.updateUser(u.id, { displayName: u.displayName, role })
      await load()
    } catch (e) {
      setError((e as Error).message)
      await load()
    }
  }

  async function resetPassword(u: UserDto) {
    const pw = prompt(`New password for ${u.displayName} (min 8 characters):`)
    if (!pw) return
    setError('')
    try {
      await api.setUserPassword(u.id, pw)
      alert('Password updated.')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function remove(u: UserDto) {
    if (!confirm(`Delete user "${u.displayName}"?`)) return
    setError('')
    try {
      await api.deleteUser(u.id)
      await load()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <div className="card">
        <h2>Add user</h2>
        <form onSubmit={create}>
          <p className="muted" style={{ marginTop: 0, fontSize: '0.82rem' }}>
            Provide an <strong>email</strong>, a <strong>username</strong>, or both — the person can
            sign in with either.
          </p>
          <div className="row">
            <div>
              <label>Email (optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="person@example.com"
              />
            </div>
            <div>
              <label>Username (optional)</label>
              <input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="e.g. jandre"
              />
            </div>
            <div>
              <label>Display name (optional)</label>
              <input
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="shown in the app"
              />
            </div>
          </div>
          <div className="row" style={{ marginTop: '0.6rem' }}>
            <div>
              <label>Temporary password</label>
              <input
                type="text"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="min 8 characters"
              />
            </div>
            <div className="shrink" style={{ flexBasis: 140 }}>
              <label>Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="primary" style={{ marginTop: '0.75rem' }}>
            Add user
          </button>
        </form>
      </div>

      <div className="card">
        <h2>Users ({users.length})</h2>
        <p className="muted" style={{ marginTop: 0, fontSize: '0.82rem' }}>
          <strong>Admin</strong>: manage everything · <strong>Staff</strong>: update stock counts ·{' '}
          <strong>Viewer</strong>: read-only
        </p>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : (
          users.map((u) => (
            <div className="list-item" key={u.id}>
              <div>
                <div>
                  <strong>{u.displayName}</strong>
                  {u.id === currentUser?.id && <span className="meta"> (you)</span>}
                </div>
                <div className="meta">
                  {[u.email, u.username && `@${u.username}`].filter(Boolean).join(' · ')}
                </div>
              </div>
              <div className="actions" style={{ alignItems: 'center' }}>
                <select
                  value={u.role}
                  onChange={(e) => changeRole(u, e.target.value as Role)}
                  style={{ width: 'auto' }}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <button onClick={() => resetPassword(u)}>Reset password</button>
                <button className="danger" onClick={() => remove(u)} disabled={u.id === currentUser?.id}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  )
}
