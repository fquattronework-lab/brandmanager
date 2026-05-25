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

function fmtDollar(n) {
  if (n === null || n === undefined) return '—'
  const abs = Math.abs(n)
  const formatted = '$' + abs.toLocaleString()
  return n < 0 ? '-' + formatted : formatted
}

function profitColor(n) {
  if (n === null || n === undefined) return 'text-gray-400'
  if (n > 0) return 'text-emerald-600'
  if (n < 0) return 'text-red-500'
  return 'text-gray-600'
}

export default function SalesTab({ brand, onRefresh }) {
  const months = getMonthKeys()
  const salesMap = {}
  ;(brand.sales_data || []).forEach(s => { salesMap[s.month] = s })

  const [editing, setEditing] = useState({})

  async function saveField(month, field, value) {
    const num = parseFloat(value)
    if (isNaN(num) || num < 0) return
    const existing = salesMap[month]
    if (existing) {
      await supabase.from('sales_data').update({ [field]: num }).eq('id', existing.id)
    } else {
      await supabase.from('sales_data').insert({ brand_id: brand.id, month, [field]: num })
    }
    onRefresh()
  }

  function EditableCell({ month, field }) {
    const val = salesMap[month]?.[field]
    const [localVal, setLocalVal] = useState(val || '')
    const key = `${month}-${field}`
    const isEditing = editing[key]

    if (isEditing) return (
      <input
        className="input text-sm py-1 w-32"
        type="number"
        value={localVal}
        onChange={e => setLocalVal(e.target.value)}
        onBlur={() => { saveField(month, field, localVal); setEditing(e => ({ ...e, [key]: false })) }}
        onKeyDown={e => {
          if (e.key === 'Enter') { saveField(month, field, localVal); setEditing(e => ({ ...e, [key]: false })) }
          if (e.key === 'Escape') setEditing(e => ({ ...e, [key]: false }))
        }}
        autoFocus
      />
    )
    return (
      <button
        onClick={() => setEditing(e => ({ ...e, [key]: true }))}
        className="text-sm text-left hover:text-gray-500 transition-colors group flex items-center gap-1"
      >
        {val !== undefined && val !== null
          ? `$${Number(val).toLocaleString()}`
          : <span className="text-gray-300">click to add</span>}
        <svg className="w-3 h-3 text-gray-300 group-hover:text-gray-400 opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
        </svg>
      </button>
    )
  }

  const recentMonths = months.slice(-3)
  const totalRevenue = recentMonths.reduce((sum, m) => sum + (salesMap[m]?.revenue || 0), 0)
  const totalCogs = recentMonths.reduce((sum, m) => sum + (salesMap[m]?.cogs || 0), 0)
  const adData = brand.ad_data || []
  const totalAdSpend = recentMonths.reduce((sum, m) => {
    const ad = adData.find(a => a.month === m)
    return sum + (ad?.budget || 0)
  }, 0)
  const totalProfit = totalRevenue - totalCogs - totalAdSpend
  const totalMargin = totalRevenue ? (totalProfit / totalRevenue * 100) : null

  return (
    <div>
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Revenue (3mo)', value: fmtDollar(totalRevenue), color: 'text-gray-900' },
          { label: 'COGS (3mo)', value: fmtDollar(totalCogs), color: 'text-gray-900' },
          { label: 'Ad spend (3mo)', value: fmtDollar(totalAdSpend), color: 'text-gray-900' },
          { label: 'Profit (3mo)', value: fmtDollar(totalProfit), color: profitColor(totalProfit), sub: totalMargin !== null ? `${totalMargin.toFixed(1)}% margin` : null },
        ].map(card => (
          <div key={card.label} className="bg-gray-50 rounded-xl p-3 border border-gray-100">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">{card.label}</p>
            <p className={`text-lg font-semibold ${card.color}`}>{card.value}</p>
            {card.sub && <p className="text-xs text-gray-400 mt-0.5">{card.sub}</p>}
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left pb-2 pr-4 label">Month</th>
              <th className="text-left pb-2 pr-4 label">Revenue</th>
              <th className="text-left pb-2 pr-4 label">COGS</th>
              <th className="text-left pb-2 pr-4 label">Ad spend</th>
              <th className="text-left pb-2 pr-4 label">Profit</th>
              <th className="text-left pb-2 label">Margin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {months.map((month) => {
              const s = salesMap[month]
              const revenue = s?.revenue ?? null
              const cogs = s?.cogs ?? null
              const ad = adData.find(a => a.month === month)
              const adSpend = ad?.budget ?? null
              const profit = (revenue !== null && cogs !== null) ? revenue - cogs - (adSpend || 0) : null
              const margin = (profit !== null && revenue) ? (profit / revenue * 100) : null

              return (
                <tr key={month} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 pr-4 font-medium text-gray-600 w-24">{monthLabel(month)}</td>
                  <td className="py-3 pr-4"><EditableCell month={month} field="revenue" /></td>
                  <td className="py-3 pr-4"><EditableCell month={month} field="cogs" /></td>
                  <td className="py-3 pr-4">
                    <span className="text-sm text-gray-500">
                      {adSpend !== null ? `$${Number(adSpend).toLocaleString()}` : <span className="text-gray-300">from ads tab</span>}
                    </span>
                  </td>
                  <td className={`py-3 pr-4 font-medium ${profitColor(profit)}`}>
                    {profit !== null ? fmtDollar(profit) : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="py-3">
                    {margin !== null ? (
                      <span className={`badge text-xs ${margin >= 20 ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : margin >= 0 ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                        {margin.toFixed(1)}%
                      </span>
                    ) : <span className="text-gray-300">—</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-4">Click revenue or COGS to edit. Ad spend pulls automatically from the Advertising tab.</p>
    </div>
  )
}
