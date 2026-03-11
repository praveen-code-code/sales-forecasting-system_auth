import { createContext, useContext, useState, useEffect, useCallback } from 'react'

// Relative URL — Vite proxy forwards /api/* to http://localhost:5000
const API = ''

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const getTokens = () => ({
    access:  sessionStorage.getItem('access_token')  || localStorage.getItem('access_token'),
    refresh: sessionStorage.getItem('refresh_token') || localStorage.getItem('refresh_token'),
  })

  const saveTokens = (access, refresh, remember = false) => {
    const store = remember ? localStorage : sessionStorage
    store.setItem('access_token', access)
    store.setItem('refresh_token', refresh)
  }

  const clearTokens = () => {
    ;['access_token', 'refresh_token'].forEach(k => {
      localStorage.removeItem(k)
      sessionStorage.removeItem(k)
    })
  }

  const refreshAccessToken = useCallback(async () => {
    const { refresh } = getTokens()
    if (!refresh) return false
    try {
      const res = await fetch(`${API}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh }),
      })
      if (!res.ok) { clearTokens(); return false }
      const data = await res.json()
      const inLocal = !!localStorage.getItem('refresh_token')
      ;(inLocal ? localStorage : sessionStorage).setItem('access_token', data.access_token)
      return data.access_token
    } catch { return false }
  }, [])

  const authFetch = useCallback(async (url, options = {}) => {
    let { access } = getTokens()
    const doFetch = (token) =>
      fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      })
    let res = await doFetch(access)
    if (res.status === 401) {
      const newToken = await refreshAccessToken()
      if (!newToken) { clearTokens(); setUser(null); return res }
      res = await doFetch(newToken)
    }
    return res
  }, [refreshAccessToken])

  useEffect(() => {
    const hydrate = async () => {
      const { access } = getTokens()
      if (!access) { setLoading(false); return }
      try {
        const res = await authFetch(`${API}/api/auth/me`)
        if (res.ok) setUser(await res.json())
        else clearTokens()
      } catch { clearTokens() }
      finally { setLoading(false) }
    }
    hydrate()
  }, [authFetch])

  const login = async (email, password, remember = false) => {
    setError(null)
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Login failed')
    saveTokens(data.access_token, data.refresh_token, remember)
    setUser(data.user)
    return data.user
  }

  const register = async (name, email, password, role = 'analyst') => {
    setError(null)
    const res = await fetch(`${API}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role }),
    })
    const data = await res.json()
    if (!res.ok) throw { fieldErrors: data.errors, message: data.error }
    saveTokens(data.access_token, data.refresh_token, false)
    setUser(data.user)
    return data.user
  }

  const logout = async () => {
    try {
      const { refresh } = getTokens()
      await authFetch(`${API}/api/auth/logout`, {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refresh }),
      })
    } catch {}
    clearTokens()
    setUser(null)
  }

  const changePassword = async (current, next) => {
    const res = await authFetch(`${API}/api/auth/change-password`, {
      method: 'POST',
      body: JSON.stringify({ current_password: current, new_password: next }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    return data.message
  }

  return (
    <AuthContext.Provider value={{
      user, loading, error,
      login, register, logout, changePassword, authFetch,
      isAuthenticated: !!user,
      isAdmin:   user?.role === 'admin',
      isManager: ['admin', 'manager'].includes(user?.role),
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>')
  return ctx
}