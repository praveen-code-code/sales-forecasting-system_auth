import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Plus, Filter, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../AuthContext'

export default function SalesData() {
  const { authFetch } = useAuth()
  const [sales, setSales] = useState([])
  const [filters, setFilters] = useState({ categories: [], regions: [], products: [] })
  const [query, setQuery] = useState({ category: '', region: '', start_date: '', end_date: '', page: 1 })
  const [pagination, setPagination] = useState({})
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ date: '', product: '', category: '', region: '', quantity: '', unit_price: '', promotion: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authFetch('/api/filters').then(r => r.json()).then(data => setFilters(data))
  }, [authFetch])

  useEffect(() => { fetchSales() }, [query])

  const fetchSales = () => {
    setLoading(true)
    const params = new URLSearchParams(Object.fromEntries(Object.entries(query).filter(([_, v]) => v)))
    authFetch(`/api/sales?${params}`)
      .then(r => r.json())
      .then(data => { setSales(data.data); setPagination(data); setLoading(false) })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    authFetch('/api/sales', {
      method: 'POST',
      body: JSON.stringify({ ...form, quantity: Number(form.quantity), unit_price: Number(form.unit_price) }),
    })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(() => {
        toast.success('Sale added!')
        setShowAdd(false)
        fetchSales()
        setForm({ date: '', product: '', category: '', region: '', quantity: '', unit_price: '', promotion: 0 })
      })
      .catch(() => toast.error('Failed to add sale'))
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Sales Data</h1>
          <p className="text-gray-400 mt-1">Manage and explore sales records</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 rounded-xl font-medium text-sm transition-colors">
          <Plus size={18} /> Add Sale
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleSubmit} className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4">New Sale Record</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <input type="date" required value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            <input placeholder="Product" required value={form.product} onChange={e => setForm({...form, product: e.target.value})} className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            <select required value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
              <option value="">Category</option>
              {filters.categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select required value={form.region} onChange={e => setForm({...form, region: e.target.value})} className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
              <option value="">Region</option>
              {filters.regions.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <input type="number" placeholder="Quantity" required min="1" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})} className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            <input type="number" placeholder="Unit Price" required step="0.01" min="0" value={form.unit_price} onChange={e => setForm({...form, unit_price: e.target.value})} className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input type="checkbox" checked={form.promotion} onChange={e => setForm({...form, promotion: e.target.checked ? 1 : 0})} className="rounded" />
              Promotion Active
            </label>
            <button type="submit" className="bg-green-600 hover:bg-green-700 rounded-xl px-6 py-2.5 text-sm font-medium transition-colors">Save Record</button>
          </div>
        </form>
      )}

      <div className="glass-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Filter size={18} className="text-gray-400" />
          <select value={query.category} onChange={e => setQuery({...query, category: e.target.value, page: 1})} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
            <option value="">All Categories</option>
            {filters.categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={query.region} onChange={e => setQuery({...query, region: e.target.value, page: 1})} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
            <option value="">All Regions</option>
            {filters.regions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <input type="date" value={query.start_date} onChange={e => setQuery({...query, start_date: e.target.value, page: 1})} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          <input type="date" value={query.end_date} onChange={e => setQuery({...query, end_date: e.target.value, page: 1})} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          <span className="text-sm text-gray-500 ml-auto">{pagination.total?.toLocaleString()} records</span>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800">
                {['Date', 'Product', 'Category', 'Region', 'Qty', 'Price', 'Total', 'Promo', 'Season'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="text-center py-12">
                  <div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
                </td></tr>
              ) : sales.map(s => (
                <tr key={s.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3 text-sm">{s.date}</td>
                  <td className="px-4 py-3 text-sm font-medium">{s.product}</td>
                  <td className="px-4 py-3"><span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">{s.category}</span></td>
                  <td className="px-4 py-3 text-sm">{s.region}</td>
                  <td className="px-4 py-3 text-sm">{s.quantity}</td>
                  <td className="px-4 py-3 text-sm">${s.unit_price}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-green-400">${s.total_sales.toLocaleString()}</td>
                  <td className="px-4 py-3">{s.promotion ? <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400">Yes</span> : <span className="text-xs text-gray-600">No</span>}</td>
                  <td className="px-4 py-3 text-sm text-gray-400">{s.season}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
          <p className="text-sm text-gray-500">Page {pagination.page} of {pagination.total_pages}</p>
          <div className="flex gap-2">
            <button disabled={query.page <= 1} onClick={() => setQuery({...query, page: query.page - 1})} className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronLeft size={16} /></button>
            <button disabled={query.page >= pagination.total_pages} onClick={() => setQuery({...query, page: query.page + 1})} className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-30 transition-colors"><ChevronRight size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  )
}