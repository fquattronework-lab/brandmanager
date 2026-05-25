import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import TasksTab from '../components/tabs/TasksTab'
import IssuesTab from '../components/tabs/IssuesTab'
import AdsTab from '../components/tabs/AdsTab'
import RoadmapTab from '../components/tabs/RoadmapTab'
import SalesTab from '../components/tabs/SalesTab'

const TABS = [
  { key: 'tasks', label: 'Tasks' },
  { key: 'issues', label: 'Issues' },
  { key: 'ads', label: 'Advertising' },
  { key: 'roadmap', label: 'Roadmap' },
  { key: 'sales', label: 'Sales data' },
]

const complexityConfig = {
  high: { label: 'High complexity', cls: 'bg-red-50 text-red-700 border border-red-100' },
  med:  { label: 'Medium complexity', cls: 'bg-amber-50 text-amber-700 border border-amber-100' },
  low:  { label: 'Low complexity', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-100' },
}

export default function BrandPage() {
  const { id } = useParams()
  const [brand, setBrand] = useState(null)
  const [activeTab, setActiveTab] = useState('tasks')
  const [loading, setLoading] = useState(true)
  const [editingName, setEditingName] = useState(false)
  const [nameVal, setNameVal] = useState('')
  const [editingComplexity, setEditingComplexity] = useState(false)

  useEffect(() => { fetchBrand() }, [id])

  async function fetchBrand() {
    const { data } = await supabase
      .from('brands')
      .select(`*, tasks(*), issues(*), sales_data(*), ad_data(*), roadmap_items(*)`)
      .eq('id', id)
      .single()
    if (data) { setBrand(data); setNameVal(data.name) }
    setLoading(false)
  }

  async function saveName() {
    if (!nameVal.trim() || nameVal === brand.name) { setEditingName(false); return }
    await supabase.from('brands').update({ name: nameVal.trim() }).eq('id', id)
    setBrand(b => ({ ...b, name: nameVal.trim() }))
    setEditingName(false)
  }

  async function saveComplexity(val) {
    await supabase.from('brands').update({ complexity: val }).eq('id', id)
    setBrand(b => ({ ...b, complexity: val }))
    setEditingComplexity(false)
  }

  if (loading) return <div className="flex items-center justify-center py-24 text-gray-400 text-sm">Loading...</div>
  if (!brand) return <div className="flex items-center justify-center py-24 text-gray-400 text-sm">Brand not found.</div>

  const openTasks = brand.tasks?.filter(t => !t.done).length || 0
  const openIssues = brand.issues?.filter(i => !i.resolved).length || 0
  const critIssues = brand.issues?.filter(i => !i.resolved && i.severity === 'critical').length || 0

  const sales = [...(brand.sales_data || [])].sort((a, b) => a.month.localeCompare(b.month))
  const latestSale = sales[sales.length - 1]?.revenue || null
  const prevSale = sales[sales.length - 2]?.revenue || null
  const growth = latestSale && prevSale ? ((latestSale - prevSale) / prevSale * 100) : null

  const ads = [...(brand.ad_data || [])].sort((a, b) => b.month.localeCompare(a.month))
  const latestRoas = ads[0]?.roas || null
  const latestBudget = ads[0]?.budget || null

  const cfg = complexityConfig[brand.complexity] || complexityConfig.med
  const tabsWithCounts = TABS.map(t => ({
    ...t,
    count: t.key === 'issues' && openIssues > 0 ? openIssues : null,
    alert: t.key === 'issues' && critIssues > 0,
  }))

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
        <Link to="/" className="hover:text-gray-600 transition-colors">All brands</Link>
        <span>/</span>
        <span className="text-gray-700 font-medium">{brand.name}</span>
      </div>

      {/* Brand header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gray-900 flex items-center justify-center text-white font-semibold text-lg">
            {brand.name.charAt(0).toUpperCase()}
          </div>
          <div>
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  className="input text-lg font-semibold py-1 w-64"
                  value={nameVal}
                  onChange={e => setNameVal(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false) }}
                  autoFocus
                />
                <button onClick={saveName} className="btn-primary py-1 px-2 text-xs">Save</button>
                <button onClick={() => setEditingName(false)} className="btn-ghost py-1 px-2 text-xs">Cancel</button>
              </div>
            ) : (
              <h1
                className="text-xl font-semibold text-gray-900 cursor-pointer hover:text-gray-600 transition-colors group flex items-center gap-2"
                onClick={() => setEditingName(true)}
                title="Click to edit"
              >
                {brand.name}
                <svg className="w-3.5 h-3.5 text-gray-300 group-hover:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
              </h1>
            )}
            <div className="flex items-center gap-2 mt-1">
              {editingComplexity ? (
                <select className="input py-0.5 text-xs w-auto" value={brand.complexity} onChange={e => saveComplexity(e.target.value)} onBlur={() => setEditingComplexity(false)} autoFocus>
                  <option value="low">Low complexity</option>
                  <option value="med">Medium complexity</option>
                  <option value="high">High complexity</option>
                </select>
              ) : (
                <span className={`badge text-xs cursor-pointer hover:opacity-80 transition-opacity ${cfg.cls}`} onClick={() => setEditingComplexity(true)} title="Click to change">
                  {cfg.label}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="label">Latest revenue</p>
          <p className="text-2xl font-semibold text-gray-900">{latestSale !== null ? `$${latestSale.toLocaleString()}` : '—'}</p>
          {growth !== null && (
            <p className={`text-xs mt-1 font-medium ${growth >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {growth >= 0 ? '+' : ''}{growth.toFixed(1)}% MoM
            </p>
          )}
        </div>
        <div className="card p-4">
          <p className="label">Ad budget</p>
          <p className="text-2xl font-semibold text-gray-900">{latestBudget ? `$${latestBudget.toLocaleString()}` : '—'}</p>
          <p className="text-xs text-gray-400 mt-1">this month</p>
        </div>
        <div className="card p-4">
          <p className="label">ROAS</p>
          <p className={`text-2xl font-semibold ${!latestRoas ? 'text-gray-900' : latestRoas >= 4 ? 'text-emerald-600' : latestRoas >= 2 ? 'text-amber-600' : 'text-red-600'}`}>
            {latestRoas ? `${latestRoas}x` : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-1">{latestRoas ? (latestRoas >= 4 ? 'Scale up' : latestRoas >= 2 ? 'Monitor' : 'Reduce spend') : 'no data'}</p>
        </div>
        <div className="card p-4">
          <p className="label">Open issues</p>
          <p className={`text-2xl font-semibold ${critIssues > 0 ? 'text-red-600' : openIssues > 0 ? 'text-amber-600' : 'text-gray-900'}`}>{openIssues}</p>
          <p className={`text-xs mt-1 ${critIssues > 0 ? 'text-red-500 font-medium' : 'text-gray-400'}`}>{critIssues > 0 ? `${critIssues} critical` : openTasks + ' tasks pending'}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="card overflow-hidden">
        <div className="border-b border-gray-100 px-1 flex overflow-x-auto">
          {tabsWithCounts.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`tab-btn flex items-center gap-1.5 ${activeTab === tab.key ? 'tab-btn-active' : ''}`}
            >
              {tab.label}
              {tab.count && (
                <span className={`badge text-xs py-0 px-1.5 ${tab.alert ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="p-5">
          {activeTab === 'tasks'   && <TasksTab brand={brand} onRefresh={fetchBrand} />}
          {activeTab === 'issues'  && <IssuesTab brand={brand} onRefresh={fetchBrand} />}
          {activeTab === 'ads'     && <AdsTab brand={brand} onRefresh={fetchBrand} />}
          {activeTab === 'roadmap' && <RoadmapTab brand={brand} onRefresh={fetchBrand} />}
          {activeTab === 'sales'   && <SalesTab brand={brand} onRefresh={fetchBrand} />}
        </div>
      </div>
    </div>
  )
}
