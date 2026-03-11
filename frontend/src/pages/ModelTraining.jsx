import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Brain, Play, Trophy, Clock, Target } from 'lucide-react'
import { useAuth } from '../AuthContext'

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981']

export default function ModelTraining() {
  const { authFetch } = useAuth()
  const [results, setResults] = useState(null)
  const [history, setHistory] = useState([])
  const [training, setTraining] = useState(false)

  useEffect(() => { fetchHistory() }, [])

  const fetchHistory = () => {
    authFetch('/api/model-history')
      .then(r => r.json())
      .then(data => setHistory(data))
  }

  const trainModels = () => {
    setTraining(true)
    authFetch('/api/train', { method: 'POST' })
      .then(r => r.ok ? r.json() : r.json().then(d => Promise.reject(d)))
      .then(data => {
        setResults(data)
        setTraining(false)
        fetchHistory()
        toast.success(`Training complete! Best model: ${data.best_model}`)
      })
      .catch(() => { setTraining(false); toast.error('Training failed') })
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">ML Model Training</h1>
          <p className="text-gray-400 mt-1">Train, compare, and deploy machine learning models</p>
        </div>
        <button onClick={trainModels} disabled={training} className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl font-medium transition-all disabled:opacity-50">
          {training ? <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div> : <Play size={18} />}
          {training ? 'Training Models...' : 'Train All Models'}
        </button>
      </div>

      {training && (
        <div className="glass-card p-8 text-center">
          <div className="animate-spin w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold mb-2">Training in Progress</h3>
          <p className="text-gray-400">Training Random Forest, Gradient Boosting, and Linear Regression models...</p>
          <div className="mt-4 w-64 mx-auto bg-gray-800 rounded-full h-2">
            <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-full h-2 animate-pulse" style={{width: '60%'}}></div>
          </div>
        </div>
      )}

      {results && (
        <>
          <div className="glass-card p-6 bg-gradient-to-r from-green-500/5 to-blue-500/5 border-green-500/20">
            <div className="flex items-center gap-3 mb-2">
              <Trophy size={24} className="text-yellow-400" />
              <div>
                <h3 className="text-lg font-semibold">Training Complete</h3>
                <p className="text-sm text-gray-400">Best model: <span className="text-green-400 font-semibold">{results.best_model}</span> · Trained on {results.training_samples.toLocaleString()} samples · Tested on {results.test_samples.toLocaleString()} samples</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {results.results.map((r, i) => (
              <div key={r.model_name} className={`glass-card p-6 ${r.model_name === results.best_model ? 'border-green-500/30 glow-green' : ''}`}>
                {r.model_name === results.best_model && (
                  <div className="flex items-center gap-1 mb-3">
                    <Trophy size={14} className="text-yellow-400" />
                    <span className="text-xs text-yellow-400 font-semibold">BEST MODEL</span>
                  </div>
                )}
                <h4 className="font-semibold text-lg mb-4">{r.model_name}</h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400 flex items-center gap-1"><Target size={12} />R² Score</span>
                    <span className="font-bold text-blue-400">{r.r2.toFixed(4)}</span>
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-2">
                    <div className="bg-blue-500 rounded-full h-2 transition-all" style={{width: `${Math.max(0, r.r2 * 100)}%`}}></div>
                  </div>
                  <div className="flex justify-between"><span className="text-sm text-gray-400">MAE</span><span className="font-medium">${r.mae}</span></div>
                  <div className="flex justify-between"><span className="text-sm text-gray-400">RMSE</span><span className="font-medium">${r.rmse}</span></div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-400">Accuracy</span>
                    <span className={`font-bold ${r.accuracy > 50 ? 'text-green-400' : 'text-yellow-400'}`}>{r.accuracy}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold mb-4">Model Comparison</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={results.results} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis type="number" stroke="#6b7280" fontSize={12} />
                <YAxis type="category" dataKey="model_name" stroke="#6b7280" fontSize={12} width={140} />
                <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '12px' }} />
                <Bar dataKey="accuracy" name="Accuracy %" radius={[0, 6, 6, 0]}>
                  {results.results.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {history.length > 0 && (
        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b border-gray-800 flex items-center gap-2">
            <Clock size={18} className="text-gray-400" />
            <h3 className="font-semibold">Training History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  {['Model', 'Accuracy', 'MAE', 'RMSE', 'R²', 'Samples', 'Trained At'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 20).map((h, i) => (
                  <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-2.5 text-sm font-medium">{h.model_name}</td>
                    <td className="px-4 py-2.5 text-sm"><span className={`font-bold ${h.accuracy > 50 ? 'text-green-400' : 'text-yellow-400'}`}>{h.accuracy}%</span></td>
                    <td className="px-4 py-2.5 text-sm">${h.mae}</td>
                    <td className="px-4 py-2.5 text-sm">${h.rmse}</td>
                    <td className="px-4 py-2.5 text-sm text-blue-400">{h.r2}</td>
                    <td className="px-4 py-2.5 text-sm">{h.training_samples?.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-500">{h.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}