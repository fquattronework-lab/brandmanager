import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AddBrandModal from '../components/AddBrandModal'

const ROAS_THRESHOLD_GOOD = 4
const ROAS_THRESHOLD_OK = 2

function growthColor(pct) {
  if (pct === null) return 'text-gray-400'
  if (pct > 0) return 'text-emerald-600'
  if (pct < 0) return 'text-red-500'
  return 'text-gray-500'
}

function growthBg(pct) {
  if (pct === null) return 'bg-gray-100 text-gray-500'
  if (pct > 0) return 'bg-emerald-50 text-emerald-700'
  if (pct < 0) return 'bg-red-50 text-red-600'
  return 'bg-gray-100 text-gray-500'
}

function roasBadge(roas) {
  if (!roas) return { label: '—', cls: 'bg-gray-100 text-gray-500' }
  if (roas >= ROAS_THRESHOLD_GOOD) return { label: `${roas}x ↑`, cls: 'bg-emerald-50 text-emerald-700' }
  if (roas >= ROAS_THRESHOLD_OK) return { label: `${roas}x`, cls: 'bg-amber-50 text-amber-700' }
  return { label: `${roas}x ↓`, cls: 'bg-red-50 text-red-600' }
}

function severityDot(severity) {
  const map = { critical: 'bg-red-500', high: 'bg-orange-400', medium: 'bg-amber-400', low: 'bg-gray-300' }
  return map[severity] || 'bg-gray-300'
}

export default function DashboardPage() {
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [sortBy, setSortBy] = useState('name')

  useEffect(() => { fetchBrands() }, [])

  async function fetchBrands() {
    setLoading(true)
    const { data, error } = await supabase
      .from('brands')
      .select(`
        *,
        tasks(id, done),
        issues(id, resolved, severity),
        sales_data(month, revenue),
        ad_data(month, budget, roas),
        roadmap_items(id, done)
      `)
      .order('name')
    if (!error) setBrands(data || [])
    setLoading(false)
  }

  function getMoMGrowth(brand) {
    const sales = brand.sales_data || []
    if (sales.length < 2) return null
    const sorted = [...sales].sort((a, b) => a.month.localeCompare(b.month))
    const prev = sorted[sorted.length - 2]?.revenue || 0
    const curr = sorted[sorted.length - 1]?.revenue || 0
    if (!prev) return null
    return ((curr - prev) / prev * 100)
  }

  function getLatestRoas(brand) {
    const ads = brand.ad_data || []
    if (!ads.length) return null
    const sorted = [...ads].sort((a, b) => b.month.localeCompare(a.month))
    return sorted[0]?.roas || null
  }

  function getLatestRevenue(brand) {
    const sales = brand.sales_data || []
    if (!sales.length) return null
    const sorted = [...sales].sort((a, b) => b.month.localeCompare(a.month))
    return sorted[0]?.revenue || 0
  }

  const filtered = brands
    .filter(b => b.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      if (sortBy === 'issues') return (b.issues?.filter(i => !i.resolved).length || 0) - (a.issues?.filter(i => !i.resolved).length || 0)
      if (sortBy === 'growth') return (getMoMGrowth(b) || -999) - (getMoMGrowth(a) || -999)
      if (sortBy === 'revenue') return (getLatestRevenue(b) || 0) - (getLatestRevenue(a) || 0)
      return 0
    })

  const totalBrands = brands.length
  const totalOpenIssues = brands.reduce((sum, b) => sum + (b.issues?.filter(i => !i.resolved).length || 0), 0)
  const totalCritical = brands.reduce((sum, b) => sum + (b.issues?.filter(i => !i.resolved && i.severity === 'critical').length || 0), 0)
  const totalPendingTasks = brands.reduce((sum, b) => sum + (b.tasks?.filter(t => !t.done).length || 0), 0)

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">All brands</h1>
          <p className="text-sm text-gray-500 mt-0.5">{totalBrands} brands · Amazon</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add brand
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total brands', value: totalBrands, sub: 'active', color: 'text-gray-900' },
          { label: 'Open tasks', value: totalPendingTasks, sub: 'across all brands', color: 'text-gray-900' },
          { label: 'Open issues', value: totalOpenIssues, sub: `${totalCritical} critical`, color: totalCritical > 0 ? 'text-red-600' : 'text-gray-900' },
          { label: 'Brands with issues', value: brands.filter(b => b.issues?.some(i => !i.resolved)).length, sub: 'need attention', color: 'text-gray-900' },
        ].map(card => (
          <div key={card.label} className="card p-4">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">{card.label}</p>
            <p className={`text-2xl font-semibold ${card.color}`}>{card.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input className="input pl-9" placeholder="Search brands..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input w-auto" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="name">Sort: Name</option>
          <option value="revenue">Sort: Revenue</option>
          <option value="growth">Sort: Growth</option>
          <option value="issues">Sort: Issues</option>
        </select>
      </div>

      {/* Brand table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/60">
              <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Brand</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Latest revenue</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">MoM growth</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">ROAS</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Tasks</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Issues</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Roadmap</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-16 text-gray-400 text-sm">Loading brands...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-16 text-gray-400 text-sm">No brands found</td></tr>
            ) : filtered.map(brand => {
              const growth = getMoMGrowth(brand)
              const roas = getLatestRoas(brand)
              const revenue = getLatestRevenue(brand)
              const openTasks = brand.tasks?.filter(t => !t.done).length || 0
              const openIssues = brand.issues?.filter(i => !i.resolved) || []
              const critIssue = openIssues.find(i => i.severity === 'critical')
              const roadmapTotal = brand.roadmap_items?.length || 0
              const roadmapDone = brand.roadmap_items?.filter(r => r.done).length || 0
              const roadmapPct = roadmapTotal ? Math.round(roadmapDone / roadmapTotal * 100) : null
              const { label: roasLabel, cls: roasCls } = roasBadge(roas)
              const complexCls = { high: 'bg-red-50 text-red-700', med: 'bg-amber-50 text-amber-700', low: 'bg-emerald-50 text-emerald-700' }

              return (
                <tr key={brand.id} className="hover:bg-gray-50/70 transition-colors group">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-gray-900 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                        {brand.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{brand.name}</p>
                        <span className={`badge text-xs mt-0.5 ${complexCls[brand.complexity] || complexCls.med}`}>
                          {brand.complexity === 'med' ? 'Medium' : brand.complexity === 'high' ? 'High' : 'Low'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-gray-900">
                    {revenue !== null ? `$${revenue.toLocaleString()}` : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3.5">
                    {growth !== null ? (
                      <span className={`badge ${growthBg(growth)}`}>
                        {growth > 0 ? '+' : ''}{growth.toFixed(1)}%
                      </span>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`badge ${roasCls}`}>{roasLabel}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    {openTasks > 0 ? (
                      <span className="badge bg-gray-100 text-gray-700">{openTasks} pending</span>
                    ) : <span className="text-gray-400 text-xs">All done</span>}
                  </td>
                  <td className="px-4 py-3.5">
                    {openIssues.length > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <div className={`w-1.5 h-1.5 rounded-full ${severityDot(critIssue?.severity || openIssues[0]?.severity)}`} />
                        <span className={`badge ${critIssue ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                          {openIssues.length} open
                        </span>
                      </div>
                    ) : <span className="text-gray-400 text-xs">Clear</span>}
                  </td>
                  <td className="px-4 py-3.5">
                    {roadmapTotal > 0 ? (
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-gray-900 rounded-full" style={{ width: `${roadmapPct}%` }} />
                        </div>
                        <span className="text-xs text-gray-500">{roadmapPct}%</span>
                      </div>
                    ) : <span className="text-gray-400 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link to={`/brand/${brand.id}`} className="btn-secondary text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                      Open →
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {showAdd && <AddBrandModal onClose={() => setShowAdd(false)} onAdded={fetchBrands} />}
    </div>
  )
}
