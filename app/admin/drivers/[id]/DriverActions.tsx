'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Driver = { id: string; name: string; monthly_salary: number; is_active: boolean; phone_number: string }

export default function DriverActions({ driver }: { driver: Driver }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [salary, setSalary] = useState(String(driver.monthly_salary))
  const [loading, setLoading] = useState(false)

  async function save() {
    setLoading(true)
    const supabase = createClient()
    await supabase.from('drivers').update({ monthly_salary: parseFloat(salary) }).eq('id', driver.id)
    setOpen(false)
    setLoading(false)
    router.refresh()
  }

  async function toggle() {
    const supabase = createClient()
    await supabase.from('drivers').update({ is_active: !driver.is_active }).eq('id', driver.id)
    router.refresh()
  }

  return (
    <>
      <div className="flex gap-2">
        <button onClick={() => setOpen(true)} className="text-sm border border-gray-300 text-gray-700 px-3 py-1.5 rounded-lg">Edit Salary</button>
        <button onClick={toggle} className={`text-sm px-3 py-1.5 rounded-lg ${driver.is_active ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-green-50 text-green-600 border border-green-200'}`}>
          {driver.is_active ? 'Deactivate' : 'Activate'}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-gray-900 mb-4">Edit Salary — {driver.name}</h3>
            <label className="text-xs font-medium text-gray-600">Monthly Salary (RM)</label>
            <input type="number" value={salary} onChange={e => setSalary(e.target.value)}
              className="w-full mt-1 border border-gray-300 rounded-xl px-3 py-2.5 text-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <div className="flex gap-2 mt-4">
              <button onClick={() => setOpen(false)} className="flex-1 border border-gray-300 text-gray-700 rounded-xl py-2.5 text-sm font-medium">Cancel</button>
              <button onClick={save} disabled={loading} className="flex-1 bg-gray-900 text-white rounded-xl py-2.5 text-sm font-medium disabled:opacity-50">
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
