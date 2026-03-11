import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, Zap, Calendar, MapPin, Tag } from 'lucide-react'
import { useAuth } from '../AuthContext'

export default function Forecast() {
  const { authFetch } = useAuth()
  const [filters, setFilters] = useState({ categories: [], regions: [] })
  const [config, setConfig] = useState({ days: 30, category: 'Electronics', region: 'North' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    authFetch('/api/filters')
      .then(r => r.json())
      .then(data => setFilters(data))
  }, [authFetch])

  const runForecast = () => {
    setLoading(true)
    authFetch('/api/forecast', {
      method: 'POST',
      body: JSON.stringify(config),
    })
      .then(r => r.ok ? r.json() : r.json().then(d => Promise.reject(d)))
      .then(data => { setResult(data); setLoading(false); toast.success('Forecast generated!') })
      .catch(err => { setLoading(false); toast.error(err.error || 'Forecast failed. Train model first.') })
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Sales Forecast</h1>
        <p className="text-gray-400 mt-1">AI-powered predictive sales analytics</p>
      </div>

      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><Zap size={20} className="text-yellow-400" /> Forecast Configuration</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2"><Calendar size={14} className="inline mr-1" />Forecast Period (days)</label>
            <input type="number" min="7" max="365" value={config.days} onChange={e => setConfig({...config, days: parseInt(e.target.value)})} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2"><Tag size={14} className="inline mr-1" />Category</label>
            <select value={config.category} onChange={e => setConfig({...config, category: e.target.value})} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
              {filters.categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2"><MapPin size={14} className="inline mr-1" />Region</label>
            <select value={config.region} onChange={e => setConfig({...config, region: e.target.value})} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
              {filters.regions.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={runForecast} disabled={loading} className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl px-6 py-2.5 text-sm font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {loading ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div> : <TrendingUp size={16} />}
              {loading ? 'Generating...' : 'Generate Forecast'}
            </button>
          </div>
        </div>
      </div>

      {result && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-card p-5 glow-blue">
              <p className="text-sm text-gray-400">Model Used</p>
              <p className="text-xl font-bold text-blue-400 mt-1">{result.model_used}</p>
            </div>
            <div className="glass-card p-5 glow-green">
              <p className="text-sm text-gray-400">Total Predicted Revenue</p>
              <p className="text-xl font-bold text-green-400 mt-1">${result.total_predicted.toLocaleString()}</p>
            </div>
            <div className="glass-card p-5 glow-purple">
              <p className="text-sm text-gray-400">Forecast Period</p>
              <p className="text-xl font-bold text-purple-400 mt-1">{result.forecast_days} Days</p>
            </div>
            <div className="glass-card p-5">
              <p className="text-sm text-gray-400">Daily Average</p>
              <p className="text-xl font-bold text-yellow-400 mt-1">${(result.total_predicted / result.forecast_days).toFixed(2)}</p>
            </div>
          </div>

          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold mb-4">Predicted Sales with Confidence Band</h3>
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={result.forecasts}>
                <defs>
                  <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={11} tickFormatter={d => d.substring(5)} />
                <YAxis stroke="#6b7280" fontSize={12} tickFormatter={v => `$${v}`} />
                <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '12px' }} formatter={(v) => [`$${v.toFixed(2)}`, '']} />
                <Area type="monotone" dataKey="confidence_upper" stroke="none" fill="url(#confGrad)" />
                <Area type="monotone" dataKey="confidence_lower" stroke="none" fill="transparent" />
                <Area type="monotone" dataKey="predicted_sales" stroke="#8b5cf6" strokeWidth={2} fill="url(#forecastGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card overflow-hidden">
            <div className="p-4 border-b border-gray-800">
              <h3 className="font-semibold">Detailed Forecast Data</h3>
            </div>
            <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-gray-900">
                  <tr className="border-b border-gray-800">
                    {['Date', 'Predicted Sales', 'Lower Bound', 'Upper Bound', 'Confidence Range'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.forecasts.map(f => (
                    <tr key={f.date} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                      <td className="px-4 py-2.5 text-sm">{f.date}</td>
                      <td className="px-4 py-2.5 text-sm font-semibold text-purple-400">${f.predicted_sales.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-400">${f.confidence_lower.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-400">${f.confidence_upper.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-500">±${((f.confidence_upper - f.confidence_lower) / 2).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}