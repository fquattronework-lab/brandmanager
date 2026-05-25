import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { format, differenceInDays, isPast } from 'date-fns'

function statusConfig(item) {
  if (item.done) return { label: 'Done', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-100' }
  if (!item.due_date) return { label: 'No date', cls: 'bg-gray-100 text-gray-500' }
  const days = differenceInDays(new Date(item.due_date), new Date())
  if (days < 0) return { label: `${Math.abs(days)}d overdue`, cls: 'bg-red-50 text-red-700 border border-red-100' }
  if (days <= 7) return { label: `${days}d left`, cls: 'bg-amber-50 text-amber-700 border border-amber-100' }
  return { label: `${days}d left`, cls: 'bg-gray-100 text-gray-600' }
}

function InlineEdit({ value, onSave, className = '', placeholder = '' }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(value || '')
  function save() { if (val.trim()) onSave(val.trim()); setEditing(false) }
  if (editing) return (
    <input className="input text-sm py-0.5 flex-1" value={val} onChange={e => setVal(e.target.value)}
      onBlur={save} onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }} autoFocus />
  )
  return (
    <span className={`cursor-pointer hover:opacity-70 transition-opacity ${className}`} onClick={() => setEditing(true)} title="Click to edit">
      {value || <span className="text-gray-400 italic text-sm">{placeholder}</span>}
    </span>
  )
}

export default function RoadmapTab({ brand, onRefresh }) {
  const [text, setText] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [loading, setLoading] = useState(false)

  const items = [...(brand.roadmap_items || [])].sort((a, b) => {
    if (!a.due_date && !b.due_date) return 0
    if (!a.due_date) return 1
    if (!b.due_date) return -1
    return a.due_date.localeCompare(b.due_date)
  })

  const done = items.filter(i => i.done).length
  const total = items.length
  const pct = total ? Math.round(done / total * 100) : 0

  async function addItem() {
    if (!text.trim()) return
    setLoading(true)
    await supabase.from('roadmap_items').insert({ brand_id: brand.id, text: text.trim(), due_date: dueDate || null, done: false })
    setText(''); setDueDate('')
    onRefresh()
    setLoading(false)
  }

  async function toggleDone(item) {
    await supabase.from('roadmap_items').update({ done: !item.done }).eq('id', item.id)
    onRefresh()
  }

  async function deleteItem(id) {
    await supabase.from('roadmap_items').delete().eq('id', id)
    onRefresh()
  }

  async function updateText(id, text) {
    await supabase.from('roadmap_items').update({ text }).eq('id', id)
    onRefresh()
  }

  async function updateDate(id, due_date) {
    await supabase.from('roadmap_items').update({ due_date: due_date || null }).eq('id', id)
    onRefresh()
  }

  return (
    <div>
      {total > 0 && (
        <div className="mb-5">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-sm font-medium text-gray-700">{done} of {total} milestones complete</p>
            <p className="text-sm font-semibold text-gray-900">{pct}%</p>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-gray-900 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <div className="flex gap-2 mb-5">
        <input className="input flex-1" placeholder="Milestone name (e.g. Listings live, A+ content approved)" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && addItem()} />
        <input className="input w-auto" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
        <button onClick={addItem} disabled={loading || !text.trim()} className="btn-primary px-4">Add</button>
      </div>

      <div className="space-y-1.5">
        {items.map(item => {
          const s = statusConfig(item)
          return (
            <div key={item.id} className={`flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 group transition-colors ${item.done ? 'opacity-60' : ''}`}>
              <button
                onClick={() => toggleDone(item)}
                className={`w-4 h-4 rounded flex-shrink-0 border flex items-center justify-center transition-all ${item.done ? 'bg-gray-900 border-gray-900' : 'border-gray-300 hover:border-gray-500'}`}
              >
                {item.done && <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
              </button>
              <div className="flex-1 min-w-0">
                <InlineEdit value={item.text} onSave={v => updateText(item.id, v)} className={`text-sm ${item.done ? 'line-through text-gray-400' : 'text-gray-800'}`} />
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <input
                  type="date"
                  value={item.due_date || ''}
                  onChange={e => updateDate(item.id, e.target.value)}
                  className="text-xs border border-gray-200 rounded-md px-2 py-0.5 bg-white focus:outline-none focus:ring-1 focus:ring-gray-900 opacity-0 group-hover:opacity-100 transition-opacity w-32"
                />
                {item.due_date && !item.done && (
                  <span className="text-xs text-gray-400">{format(new Date(item.due_date), 'MMM d')}</span>
                )}
                <span className={`badge text-xs ${s.cls}`}>{s.label}</span>
                <button onClick={() => deleteItem(item.id)} className="btn-ghost p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>
          )
        })}

        {!items.length && (
          <div className="text-center py-12 text-gray-400">
            <svg className="w-8 h-8 mx-auto mb-2 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
            <p className="text-sm">No milestones yet — add the first one above</p>
          </div>
        )}
      </div>
    </div>
  )
}
