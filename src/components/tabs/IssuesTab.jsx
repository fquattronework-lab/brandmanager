import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { format } from 'date-fns'

const SEV = {
  critical: { label: 'Critical', cls: 'bg-red-50 text-red-700 border border-red-100', bar: 'bg-red-500' },
  high:     { label: 'High',     cls: 'bg-orange-50 text-orange-700 border border-orange-100', bar: 'bg-orange-400' },
  medium:   { label: 'Medium',   cls: 'bg-amber-50 text-amber-700 border border-amber-100', bar: 'bg-amber-400' },
  low:      { label: 'Low',      cls: 'bg-gray-100 text-gray-600', bar: 'bg-gray-300' },
}
const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3 }

function InlineEdit({ value, onSave, multiline = false, className = '', placeholder = '' }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(value || '')
  function save() { onSave(val.trim() || value); setEditing(false) }
  if (editing) {
    if (multiline) return (
      <textarea className="input text-sm w-full min-h-[80px]" value={val} onChange={e => setVal(e.target.value)}
        onBlur={save} onKeyDown={e => e.key === 'Escape' && setEditing(false)} autoFocus />
    )
    return <input className={`input text-sm ${className}`} value={val} onChange={e => setVal(e.target.value)}
      onBlur={save} onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }} autoFocus />
  }
  return (
    <span className={`cursor-pointer hover:opacity-70 transition-opacity ${className}`} onClick={() => setEditing(true)} title="Click to edit">
      {value || <span className="text-gray-400 italic">{placeholder}</span>}
    </span>
  )
}

export default function IssuesTab({ brand, onRefresh }) {
  const [filter, setFilter] = useState('open')
  const [expanded, setExpanded] = useState({})
  const [showForm, setShowForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newSev, setNewSev] = useState('medium')
  const [newNotes, setNewNotes] = useState('')
  const [loading, setLoading] = useState(false)

  const issues = [...(brand.issues || [])].sort((a, b) => {
    if (a.resolved !== b.resolved) return a.resolved ? 1 : -1
    return (SEV_ORDER[a.severity] ?? 4) - (SEV_ORDER[b.severity] ?? 4)
  })

  const open = issues.filter(i => !i.resolved)
  const resolved = issues.filter(i => i.resolved)
  const shown = filter === 'open' ? open : filter === 'resolved' ? resolved : issues

  async function addIssue() {
    if (!newTitle.trim()) return
    setLoading(true)
    await supabase.from('issues').insert({
      brand_id: brand.id, title: newTitle.trim(), severity: newSev,
      notes: newNotes.trim(), resolved: false
    })
    setNewTitle(''); setNewSev('medium'); setNewNotes(''); setShowForm(false)
    onRefresh()
    setLoading(false)
  }

  async function toggleResolved(issue) {
    await supabase.from('issues').update({ resolved: !issue.resolved }).eq('id', issue.id)
    onRefresh()
  }

  async function deleteIssue(id) {
    await supabase.from('issues').delete().eq('id', id)
    onRefresh()
  }

  async function updateField(id, field, val) {
    await supabase.from('issues').update({ [field]: val }).eq('id', id)
    onRefresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          {[['open', `Open (${open.length})`], ['resolved', `Resolved (${resolved.length})`], ['all', `All (${issues.length})`]].map(([key, label]) => (
            <button key={key} onClick={() => setFilter(key)}
              className={`text-xs font-medium px-3 py-1.5 rounded-md transition-all ${filter === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {label}
            </button>
          ))}
        </div>
        <button onClick={() => setShowForm(s => !s)} className="btn-primary gap-1.5">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Log issue
        </button>
      </div>

      {showForm && (
        <div className="card p-4 mb-5 border-gray-200">
          <h3 className="text-sm font-medium text-gray-900 mb-3">New issue</h3>
          <div className="space-y-3">
            <input className="input" placeholder="Issue title (e.g. No brand registry enrolled)" value={newTitle} onChange={e => setNewTitle(e.target.value)} autoFocus />
            <select className="input" value={newSev} onChange={e => setNewSev(e.target.value)}>
              <option value="critical">Critical — blocking or time-sensitive</option>
              <option value="high">High — needs action soon</option>
              <option value="medium">Medium — monitor closely</option>
              <option value="low">Low — FYI / informational</option>
            </select>
            <textarea className="input min-h-[80px]" placeholder="Notes, context, next steps..." value={newNotes} onChange={e => setNewNotes(e.target.value)} />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={addIssue} disabled={loading || !newTitle.trim()} className="btn-primary">
                {loading ? 'Saving...' : 'Log issue'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {shown.map(issue => {
          const s = SEV[issue.severity] || SEV.low
          const isExpanded = expanded[issue.id]
          return (
            <div key={issue.id} className={`card overflow-hidden border-l-4 ${s.bar.replace('bg-', 'border-l-')} ${issue.resolved ? 'opacity-60' : ''}`}
              style={{ borderLeftColor: issue.resolved ? '#9CA3AF' : undefined }}>
              <div className="flex items-start gap-3 p-4 cursor-pointer" onClick={() => setExpanded(e => ({ ...e, [issue.id]: !e[issue.id] }))}>
                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${s.bar}`} />
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium ${issue.resolved ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                    <InlineEdit value={issue.title} onSave={v => updateField(issue.id, 'title', v)} className="font-medium" />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {issue.created_at ? format(new Date(issue.created_at), 'MMM d, yyyy') : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {issue.resolved ? (
                    <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs">Resolved</span>
                  ) : (
                    <select
                      className="text-xs border border-gray-200 rounded-md px-1.5 py-0.5 bg-white focus:outline-none focus:ring-1 focus:ring-gray-900"
                      value={issue.severity}
                      onClick={e => e.stopPropagation()}
                      onChange={e => { e.stopPropagation(); updateField(issue.id, 'severity', e.target.value) }}
                    >
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  )}
                  <svg className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50">
                  <p className="label mb-1.5">Notes</p>
                  <div className="text-sm text-gray-700 mb-4">
                    <InlineEdit
                      value={issue.notes}
                      onSave={v => updateField(issue.id, 'notes', v)}
                      multiline
                      placeholder="Add notes, context, or next steps..."
                      className="leading-relaxed"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggleResolved(issue)} className={issue.resolved ? 'btn-secondary text-xs' : 'btn text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'}>
                      {issue.resolved ? 'Reopen issue' : '✓ Mark resolved'}
                    </button>
                    <button onClick={() => deleteIssue(issue.id)} className="btn-danger text-xs">Delete</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {shown.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <svg className="w-8 h-8 mx-auto mb-2 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <p className="text-sm">{filter === 'open' ? 'No open issues — looking good!' : 'Nothing here yet.'}</p>
          </div>
        )}
      </div>
    </div>
  )
}
