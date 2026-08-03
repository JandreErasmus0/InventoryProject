import { useState } from 'react'
import { useAuth } from '../auth'
import { IconBox } from '../icons'

export default function LoginPage() {
  const { login } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(identifier.trim(), password)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card" onSubmit={submit}>
        <div className="brand-mark"><IconBox size={24} /></div>
        <h1>Inventory &amp; Build Planner</h1>
        <p className="muted" style={{ marginTop: '0.25rem' }}>Sign in to continue</p>

        <div style={{ marginTop: '1rem' }}>
          <label>Email or username</label>
          <input
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="you@example.com or your username"
          />
        </div>
        <div style={{ marginTop: '0.6rem' }}>
          <label>Password</label>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" className="primary" disabled={busy} style={{ marginTop: '1rem', width: '100%' }}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
