import React from 'react'
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { BarChart3, TrendingUp, Database, Brain, LayoutDashboard, LogOut, User } from 'lucide-react'
import { AuthProvider, useAuth } from './AuthContext'
import ProtectedRoute from './ProtectedRoute'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import SalesData from './pages/SalesData'
import Forecast from './pages/Forecast'
import Analytics from './pages/Analytics'
import ModelTraining from './pages/ModelTraining'

const navItems = [
  { path: '/',          icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/sales',     icon: Database,        label: 'Sales Data' },
  { path: '/forecast',  icon: TrendingUp,      label: 'Forecast' },
  { path: '/analytics', icon: BarChart3,       label: 'Analytics' },
  { path: '/training',  icon: Brain,           label: 'ML Models' },
]

const ROLE_STYLES = {
  admin:   { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/25' },
  manager: { bg: 'bg-blue-500/15',   text: 'text-blue-400',   border: 'border-blue-500/25'   },
  analyst: { bg: 'bg-green-500/15',  text: 'text-green-400',  border: 'border-green-500/25'  },
}

function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const role = ROLE_STYLES[user?.role] || ROLE_STYLES.analyst

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside className="w-72 bg-gray-900/80 backdrop-blur-xl border-r border-gray-800/50 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-800/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <TrendingUp size={22} />
          </div>
          <div>
            <h1 className="text-lg font-bold gradient-text">SalesCast AI</h1>
            <p className="text-xs text-gray-500">ML-Powered Forecasting</p>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
              }`
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="p-4 border-t border-gray-800/50 space-y-3">
        {/* System status */}
        <div className="glass-card p-4">
          <p className="text-xs text-gray-400">System Status</p>
          <div className="flex items-center gap-2 mt-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
            <span className="text-sm text-green-400">All Systems Operational</span>
          </div>
        </div>

        {/* User info + logout */}
        {user && (
          <div className="glass-card p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500/30 to-purple-500/30 border border-white/10 flex items-center justify-center flex-shrink-0">
                <User size={16} className="text-gray-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border capitalize ${role.bg} ${role.text} ${role.border}`}>
                {user.role}
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-400 transition-colors"
              >
                <LogOut size={13} />
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}

function AppLayout() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Only show sidebar when logged in */}
      {isAuthenticated && <Sidebar />}

      <main className="flex-1 overflow-y-auto">
        <Routes>
          {/* Public */}
          <Route path="/login"     element={<AuthPage />} />

          {/* Protected */}
          <Route path="/"          element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/sales"     element={<ProtectedRoute><SalesData /></ProtectedRoute>} />
          <Route path="/forecast"  element={<ProtectedRoute><Forecast /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
          <Route path="/training"  element={<ProtectedRoute role="manager"><ModelTraining /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{
          style: { background: '#1f2937', color: '#fff', border: '1px solid #374151' }
        }} />
        <AppLayout />
      </AuthProvider>
    </Router>
  )
}