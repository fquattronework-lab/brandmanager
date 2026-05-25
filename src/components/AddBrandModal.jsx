import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AddBrandModal({ onClose, onAdded }) {
  const [name, setName] = useState('')
  const [complexity, setComplexity] = useState('med')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    const { error } = await supabase.from('brands').insert({ name: name.trim(), complexity })
    if (!error) { onAdded(); onClose() }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Add new brand</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Brand name</label>
            <input className="input" placeholder="e.g. Aria Skincare" value={name} onChange={e => setName(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="label">Complexity</label>
            <select className="input" value={complexity} onChange={e => setComplexity(e.target.value)}>
              <option value="low">Low — simple catalog, few SKUs</option>
              <option value="med">Medium — moderate complexity</option>
              <option value="high">High — large catalog, complex ops</option>
            </select>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center py-2.5">Cancel</button>
            <button type="submit" disabled={loading || !name.trim()} className="btn-primary flex-1 justify-center py-2.5">
              {loading ? 'Adding...' : 'Add brand'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
