'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { format } from 'date-fns'

export default function AddHolidayButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [loading, setLoading] = useState(false)

  async function save() {
    setLoading(true)
    const supabase = createClient()
    await supabase.from('public_holidays').insert({ name, date })
    setOpen(false); setName(''); setLoading(false)
    router.refresh()
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1 text-sm bg-gray-800 text-white px-3 py-1.5 rounded-lg">
        <Plus size={14} /> Add
      </button>
      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-gray-900 mb-4">Add Public Holiday</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-600">Holiday Name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Hari Raya Aidilfitri"
                  className="w-full mt-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)}
                  className="w-full mt-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setOpen(false)} className="flex-1 border border-gray-300 text-gray-700 rounded-xl py-2.5 text-sm font-medium">Cancel</button>
              <button onClick={save} disabled={loading || !name} className="flex-1 bg-gray-900 text-white rounded-xl py-2.5 text-sm font-medium disabled:opacity-50">
                {loading ? 'Saving...' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
