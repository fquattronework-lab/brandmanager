import { useState } from 'react'
import { supabase } from '../../lib/supabase'

const PRIORITY_CONFIG = {
  high:   { label: 'High',   cls: 'bg-red-50 text-red-700 border border-red-100' },
  med:    { label: 'Medium', cls: 'bg-amber-50 text-amber-700 border border-amber-100' },
  low:    { label: 'Low',    cls: 'bg-gray-100 text-gray-600' },
}

function InlineEdit({ value, onSave, className = '' }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(value)
  function save() { if (val.trim()) onSave(val.trim()); setEditing(false) }
  if (editing) return (
    <input
      className="input py-0.5 text-sm flex-1"
      value={val}
      onChange={e => setVal(e.target.value)}
      onBlur={save}
      onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false) }}
      autoFocus
    />
  )
  return <span className={`cursor-pointer hover:text-gray-500 transition-colors ${className}`} onClick={() => setEditing(true)}>{value}</span>
}

export default function TasksTab({ brand, onRefresh }) {
  const [text, setText] = useState('')
  const [priority, setPriority] = useState('med')
  const [loading, setLoading] = useState(false)

  const pending = (brand.tasks || []).filter(t => !t.done).sort((a, b) => {
    const order = { high: 0, med: 1, low: 2 }
    return (order[a.priority] ?? 1) - (order[b.priority] ?? 1)
  })
  const done = (brand.tasks || []).filter(t => t.done)

  async function addTask() {
    if (!text.trim()) return
    setLoading(true)
    await supabase.from('tasks').insert({ brand_id: brand.id, text: text.trim(), priority, done: false })
    setText('')
    onRefresh()
    setLoading(false)
  }

  async function toggleDone(task) {
    await supabase.from('tasks').update({ done: !task.done }).eq('id', task.id)
    onRefresh()
  }

  async function deleteTask(id) {
    await supabase.from('tasks').delete().eq('id', id)
    onRefresh()
  }

  async function updateText(id, text) {
    await supabase.from('tasks').update({ text }).eq('id', id)
    onRefresh()
  }

  async function updatePriority(id, priority) {
    await supabase.from('tasks').update({ priority }).eq('id', id)
    onRefresh()
  }

  function TaskRow({ task }) {
    return (
      <div className={`flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-gray-50 group transition-colors ${task.done ? 'opacity-60' : ''}`}>
        <button
          onClick={() => toggleDone(task)}
          className={`w-4 h-4 rounded flex-shrink-0 border flex items-center justify-center transition-all ${task.done ? 'bg-gray-900 border-gray-900' : 'border-gray-300 hover:border-gray-500'}`}
        >
          {task.done && <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
        </button>
        <div className="flex-1 min-w-0">
          <InlineEdit
            value={task.text}
            onSave={val => updateText(task.id, val)}
            className={`text-sm ${task.done ? 'line-through text-gray-400' : 'text-gray-800'}`}
          />
        </div>
        <select
          className="text-xs border-0 bg-transparent text-gray-400 cursor-pointer focus:outline-none opacity-0 group-hover:opacity-100 transition-opacity"
          value={task.priority}
          onChange={e => updatePriority(task.id, e.target.value)}
        >
          <option value="high">High</option>
          <option value="med">Medium</option>
          <option value="low">Low</option>
        </select>
        <span className={`badge text-xs ${PRIORITY_CONFIG[task.priority]?.cls || ''}`}>
          {PRIORITY_CONFIG[task.priority]?.label || task.priority}
        </span>
        <button onClick={() => deleteTask(task.id)} className="btn-ghost p-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex gap-2 mb-5">
        <input
          className="input flex-1"
          placeholder="Add a task..."
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addTask()}
        />
        <select className="input w-auto" value={priority} onChange={e => setPriority(e.target.value)}>
          <option value="high">High</option>
          <option value="med">Medium</option>
          <option value="low">Low</option>
        </select>
        <button onClick={addTask} disabled={loading || !text.trim()} className="btn-primary px-4">Add</button>
      </div>

      {pending.length > 0 && (
        <div className="mb-4">
          <p className="label mb-2">Pending · {pending.length}</p>
          <div className="space-y-0.5">{pending.map(t => <TaskRow key={t.id} task={t} />)}</div>
        </div>
      )}

      {done.length > 0 && (
        <div>
          <p className="label mb-2">Completed · {done.length}</p>
          <div className="space-y-0.5">{done.map(t => <TaskRow key={t.id} task={t} />)}</div>
        </div>
      )}

      {!pending.length && !done.length && (
        <div className="text-center py-12 text-gray-400">
          <svg className="w-8 h-8 mx-auto mb-2 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
          <p className="text-sm">No tasks yet — add one above</p>
        </div>
      )}
    </div>
  )
}
