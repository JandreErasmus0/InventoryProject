import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, setToken, setUnauthorizedHandler, getToken, type Role, type UserDto } from './api'

interface AuthState {
  user: UserDto | null
  loading: boolean
  login: (identifier: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // If a 401 comes back mid-session, drop the user back to the login screen.
    setUnauthorizedHandler(() => setUser(null))

    // Restore an existing session by validating the stored token.
    if (getToken()) {
      api
        .me()
        .then(setUser)
        .catch(() => setUser(null))
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  async function login(identifier: string, password: string) {
    const res = await api.login(identifier, password)
    setToken(res.token)
    setUser(res.user)
  }

  function logout() {
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

// Permission helpers derived from the current role.
// eslint-disable-next-line react-refresh/only-export-components
export function can(role: Role | undefined) {
  return {
    manageItems: role === 'Admin',
    manageRecipes: role === 'Admin',
    manageUsers: role === 'Admin',
    updateStock: role === 'Admin' || role === 'Staff',
  }
}
