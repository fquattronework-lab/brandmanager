import { useState } from 'react'
import { supabase } from '../../lib/supabase'

const MONTHS_BACK = 12

function getMonthKeys() {
  const keys = []
  const now = new Date()
  for (let i = MONTHS_BACK - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return keys
}

function monthLabel(key) {
  const [y, m] = key.split('-')
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[parseInt(m) - 1]} ${y}`
}

export default function SalesTab({ brand, onRefresh }) {
  const months = getMonthKeys()
  const salesMap = {}
  ;(brand.sales_data || []).forEach(s => { salesMap[s.month] = s })

  const [editing, setEditing] = useState({})

  async function saveRevenue(month, value) {
    const num = parseFloat(value)
    if (isNaN(num) || num < 0) return
    const existing = salesMap[month]
    if (existing) {
      await supabase.from('sales_data').update({ revenue: num }).eq('id', existing.id)
    } else {
      await supabase.from('sales_data').insert({ brand_id: brand.id, month, revenue: num })
    }
    onRefresh()
  }

  function EditableRevenue({ month }) {
    const val = salesMap[month]?.revenue
    const [localVal, setLocalVal] = useState(val || '')
    const isEditing = editing[month]

    if (isEditing) return (
      <input
        className="input text-sm py-1 w-36"
        type="number"
        value={localVal}
        onChange={e => setLocalVal(e.target.value)}
        onBlur={() => { saveRevenue(month, localVal); setEditing(e => ({ ...e, [month]: false })) }}
        onKeyDown={e => {
          if (e.key === 'Enter') { saveRevenue(month, localVal); setEditing(e => ({ ...e, [month]: false })) }
          if (e.key === 'Escape') setEditing(e => ({ ...e, [month]: false }))
        }}
        autoFocus
      />
    )
    return (
      <button
        onClick={() => setEditing(e => ({ ...e, [month]: true }))}
        className="text-sm text-left hover:text-gray-500 transition-colors min-w-[100px] group flex items-center gap-1"
      >
        {val !== undefined && val !== null ? `$${Number(val).toLocaleString()}` : <span className="text-gray-300">click to add</span>}
        <svg className="w-3 h-3 text-gray-300 group-hover:text-gray-400 opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
      </button>
    )
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left pb-2 pr-6 label">Month</th>
              <th className="text-left pb-2 pr-6 label">Revenue</th>
              <th className="text-left pb-2 pr-6 label">vs prior month</th>
              <th className="text-left pb-2 label">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {months.map((month, i) => {
              const curr = salesMap[month]?.revenue
              const prev = i > 0 ? salesMap[months[i - 1]]?.revenue : null
              const diff = curr !== undefined && prev !== undefined ? curr - prev : null
              const pct = diff !== null && prev ? (diff / prev * 100) : null
              const isPos = diff !== null && diff >= 0

              return (
                <tr key={month} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 pr-6 font-medium text-gray-600">{monthLabel(month)}</td>
                  <td className="py-3 pr-6"><EditableRevenue month={month} /></td>
                  <td className="py-3 pr-6 text-gray-400">{prev !== undefined && prev !== null ? `$${Number(prev).toLocaleString()}` : '—'}</td>
                  <td className="py-3">
                    {diff !== null ? (
                      <span className={`badge text-xs ${isPos ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                        {isPos ? '+' : ''}${Math.abs(diff).toLocaleString()} ({pct !== null ? (pct >= 0 ? '+' : '') + pct.toFixed(1) + '%' : '—'})
                      </span>
                    ) : <span className="text-gray-300">—</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-4">Click any revenue cell to edit. Changes save automatically.</p>
    </div>
  )
}
