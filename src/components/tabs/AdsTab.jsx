import { useState } from 'react'
import { supabase } from '../../lib/supabase'

const MONTHS_BACK = 6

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

function roasConfig(roas) {
  if (!roas) return { label: '—', cls: 'text-gray-400', badge: 'bg-gray-100 text-gray-500' }
  if (roas >= 4) return { label: `${roas}x`, cls: 'text-emerald-600 font-semibold', badge: 'bg-emerald-50 text-emerald-700 border border-emerald-100', signal: 'Scale up ↑' }
  if (roas >= 2) return { label: `${roas}x`, cls: 'text-amber-600 font-semibold', badge: 'bg-amber-50 text-amber-700 border border-amber-100', signal: 'Monitor' }
  return { label: `${roas}x`, cls: 'text-red-500 font-semibold', badge: 'bg-red-50 text-red-600 border border-red-100', signal: 'Reduce spend ↓' }
}

export default function AdsTab({ brand, onRefresh }) {
  const months = getMonthKeys()
  const adMap = {}
  ;(brand.ad_data || []).forEach(a => { adMap[a.month] = a })

  const [editing, setEditing] = useState({})
  const [saving, setSaving] = useState({})

  async function saveField(month, field, value) {
    const num = parseFloat(value)
    if (isNaN(num)) return
    setSaving(s => ({ ...s, [`${month}-${field}`]: true }))
    const existing = adMap[month]
    if (existing) {
      await supabase.from('ad_data').update({ [field]: num }).eq('id', existing.id)
    } else {
      await supabase.from('ad_data').insert({ brand_id: brand.id, month, [field]: num })
    }
    onRefresh()
    setSaving(s => ({ ...s, [`${month}-${field}`]: false }))
  }

  const latestMonth = months[months.length - 1]
  const latestAd = adMap[latestMonth]
  const latestRoas = latestAd?.roas || null
  const cfg = roasConfig(latestRoas)

  const recommendation = !latestRoas
    ? 'Enter ad budget and ROAS data below to get a scaling recommendation.'
    : latestRoas >= 4
    ? `ROAS of ${latestRoas}x is strong. Your ads are generating excellent returns. A 20–30% budget increase is worth testing — maintain spend if CPCs stay stable.`
    : latestRoas >= 2
    ? `ROAS of ${latestRoas}x is acceptable but has room to grow. Hold current spend and optimize campaigns — improve keywords, bids, and creatives before scaling budget.`
    : `ROAS of ${latestRoas}x is below break-even for most categories. Reduce spend or pause underperforming campaigns and investigate what's dragging performance.`

  const recBorderColor = !latestRoas ? '#E5E7EB' : latestRoas >= 4 ? '#6EE7B7' : latestRoas >= 2 ? '#FCD34D' : '#FCA5A5'

  function EditableCell({ month, field, value, prefix = '', suffix = '', step = '1' }) {
    const key = `${month}-${field}`
    const isEditing = editing[key]
    const isSaving = saving[key]
    const [val, setVal] = useState(value || '')

    if (isEditing) return (
      <input
        className="input text-sm py-1 w-28"
        type="number" step={step}
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={() => { saveField(month, field, val); setEditing(e => ({ ...e, [key]: false })) }}
        onKeyDown={e => { if (e.key === 'Enter') { saveField(month, field, val); setEditing(e => ({ ...e, [key]: false })) } if (e.key === 'Escape') setEditing(e => ({ ...e, [key]: false })) }}
        autoFocus
      />
    )
    return (
      <button
        onClick={() => setEditing(e => ({ ...e, [key]: true }))}
        className="text-sm text-left hover:text-gray-500 transition-colors min-w-[80px] group flex items-center gap-1"
      >
        {value ? `${prefix}${Number(value).toLocaleString()}${suffix}` : <span className="text-gray-300">click to add</span>}
        <svg className="w-3 h-3 text-gray-300 group-hover:text-gray-400 opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
      </button>
    )
  }

  return (
    <div>
      {/* Recommendation box */}
      <div className="rounded-xl p-4 mb-6 border-2" style={{ borderColor: recBorderColor, background: '#FAFAFA' }}>
        <div className="flex items-center gap-2 mb-1.5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Scaling recommendation</p>
          {latestRoas && <span className={`badge text-xs ${cfg.badge}`}>{cfg.signal}</span>}
        </div>
        <p className="text-sm text-gray-700 leading-relaxed">{recommendation}</p>
      </div>

      {/* Data table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left pb-2 pr-4 label">Month</th>
              <th className="text-left pb-2 pr-4 label">Ad budget</th>
              <th className="text-left pb-2 pr-4 label">ROAS</th>
              <th className="text-left pb-2 label">Signal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {months.map(month => {
              const ad = adMap[month]
              const rc = roasConfig(ad?.roas)
              return (
                <tr key={month} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 pr-4 font-medium text-gray-600 w-28">{monthLabel(month)}</td>
                  <td className="py-3 pr-4">
                    <EditableCell month={month} field="budget" value={ad?.budget} prefix="$" />
                  </td>
                  <td className="py-3 pr-4">
                    <EditableCell month={month} field="roas" value={ad?.roas} suffix="x" step="0.1" />
                  </td>
                  <td className="py-3">
                    {ad?.roas ? <span className={`badge text-xs ${rc.badge}`}>{rc.signal}</span> : <span className="text-gray-300 text-xs">—</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-4">Click any cell to edit. Changes save automatically.</p>
    </div>
  )
}
