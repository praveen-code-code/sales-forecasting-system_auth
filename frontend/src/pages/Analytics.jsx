import React, { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Cell } from 'recharts'
import { BarChart3, Sun, Megaphone } from 'lucide-react'
import { useAuth } from '../AuthContext'

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function Analytics() {
  const { authFetch } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authFetch('/api/analytics/seasonal')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [authFetch])

  if (loading) return <div className="flex items-center justify-center h-full"><div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full"></div></div>
  if (!data) return <div className="p-8 text-red-400">Failed to load analytics data.</div>

  const seasons = [...new Set(data.seasonal.map(s => s.season))]
  const seasonData = seasons.map(s => {
    const items = data.seasonal.filter(d => d.season === s)
    return { season: s, total: items.reduce((a, b) => a + b.total_sales, 0), orders: items.reduce((a, b) => a + b.order_count, 0) }
  })
  const dailyData = data.daily_pattern.map(d => ({ ...d, day: DAY_NAMES[d.day_of_week], avg_sales: Math.round(d.avg_sales) }))

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Advanced Analytics</h1>
        <p className="text-gray-400 mt-1">Deep insights into sales patterns and trends</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><Sun size={18} className="text-yellow-400" /> Seasonal Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={seasonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="season" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} tickFormatter={v => `$${(v/1000).toFixed(0)}K`} />
              <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '12px' }} formatter={(v) => `$${v.toLocaleString()}`} />
              <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                {seasonData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><BarChart3 size={18} className="text-blue-400" /> Daily Sales Pattern</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart outerRadius={100} data={dailyData}>
              <PolarGrid stroke="#374151" />
              <PolarAngleAxis dataKey="day" stroke="#6b7280" fontSize={11} />
              <PolarRadiusAxis stroke="#374151" fontSize={10} />
              <Radar name="Avg Sales" dataKey="avg_sales" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><Megaphone size={18} className="text-pink-400" /> Promotion Impact</h3>
          <div className="grid grid-cols-2 gap-6">
            {data.promotion_impact.map(p => (
              <div key={p.promotion} className={`p-6 rounded-xl ${p.promotion ? 'bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/20' : 'bg-gray-800/50 border border-gray-700/50'}`}>
                <p className="text-sm text-gray-400 mb-1">{p.promotion ? 'With Promotion' : 'Without Promotion'}</p>
                <p className="text-3xl font-bold">${Math.round(p.avg_sales)}</p>
                <p className="text-sm text-gray-500 mt-1">Avg per transaction</p>
                <div className="mt-3 pt-3 border-t border-gray-700/50">
                  <p className="text-sm text-gray-400">Total: <span className="text-white font-medium">${p.total_sales.toLocaleString()}</span></p>
                  <p className="text-sm text-gray-400">Orders: <span className="text-white font-medium">{p.count.toLocaleString()}</span></p>
                </div>
              </div>
            ))}
          </div>
          {data.promotion_impact.length >= 2 && (
            <div className="mt-4 p-4 rounded-xl bg-green-500/10 border border-green-500/20">
              <p className="text-sm text-green-400">
                Promotions increase average transaction value by <strong>${(data.promotion_impact.find(p=>p.promotion)?.avg_sales - data.promotion_impact.find(p=>!p.promotion)?.avg_sales || 0).toFixed(2)}</strong>
              </p>
            </div>
          )}
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4">Category × Season Matrix</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left px-3 py-2 text-xs text-gray-400 font-semibold">Category</th>
                  {seasons.map(s => <th key={s} className="text-center px-3 py-2 text-xs text-gray-400 font-semibold">{s}</th>)}
                </tr>
              </thead>
              <tbody>
                {[...new Set(data.seasonal.map(s => s.category))].map(cat => (
                  <tr key={cat} className="border-b border-gray-800/50">
                    <td className="px-3 py-3 text-sm font-medium">{cat}</td>
                    {seasons.map(s => {
                      const item = data.seasonal.find(d => d.season === s && d.category === cat)
                      const val = item?.total_sales || 0
                      const max = Math.max(...data.seasonal.map(d => d.total_sales))
                      const intensity = val / max
                      return (
                        <td key={s} className="text-center px-3 py-3">
                          <div className="rounded-lg px-2 py-1 text-xs font-medium" style={{ backgroundColor: `rgba(59,130,246,${intensity*0.5})`, color: intensity > 0.3 ? '#93c5fd' : '#6b7280' }}>
                            ${(val/1000).toFixed(0)}K
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}