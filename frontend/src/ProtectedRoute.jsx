import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

/**
 * Wraps routes that require authentication (and optionally a role).
 *
 * Usage:
 *   <ProtectedRoute>            — any logged-in user
 *   <ProtectedRoute role="admin">   — admin only
 *   <ProtectedRoute role="manager"> — manager or admin
 */
export default function ProtectedRoute({ children, role }) {
  const { isAuthenticated, loading, user } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: '#0f172a',
      }}>
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px',
        }}>
          <div style={{
            width: '36px', height: '36px',
            border: '3px solid rgba(99,102,241,0.2)',
            borderTopColor: '#6366f1',
            borderRadius: '50%',
            animation: 'spin 0.7s linear infinite',
          }} />
          <span style={{ color: '#475569', fontSize: '13px', fontFamily: 'DM Sans, sans-serif' }}>
            Loading…
          </span>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Role guard: 'admin' can access everything; 'manager' can access manager routes
  if (role === 'admin' && user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }
  if (role === 'manager' && !['admin', 'manager'].includes(user?.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
