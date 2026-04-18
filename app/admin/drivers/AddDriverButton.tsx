'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'

export default function AddDriverButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [salary, setSalary] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setLoading(true)
    setError('')
    const formatted = phone.startsWith('+') ? phone : `+60${phone.replace(/^0/, '')}`
    const res = await fetch('/api/drivers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        phone_number: formatted,
        email: email.trim().toLowerCase(),
        monthly_salary: parseFloat(salary),
      }),
    })
    const json = await res.json()
    if (!res.ok) {
      setError(json.error ?? 'Something went wrong')
    } else {
      setOpen(false); setName(''); setPhone(''); setEmail(''); setSalary('')
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1 bg-gray-900 text-white text-sm font-medium px-3 py-2 rounded-lg">
        <Plus size={14} /> Add Driver
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-gray-900 mb-1">Add New Driver</h3>
            <p className="text-xs text-gray-500 mb-4">A password setup email will be sent to the driver automatically.</p>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-600">Full Name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Ahmad bin Ali"
                  className="w-full mt-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Email (for login)</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ahmad@example.com"
                  className="w-full mt-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Phone Number</label>
                <div className="flex mt-1">
                  <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">+60</span>
                  <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="12-3456789"
                    className="flex-1 border border-gray-300 rounded-r-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Monthly Salary (RM)</label>
                <input type="number" value={salary} onChange={e => setSalary(e.target.value)} placeholder="2500"
                  className="w-full mt-1 border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              {error && <p className="text-red-600 text-xs">{error}</p>}
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setOpen(false)} className="flex-1 border border-gray-300 text-gray-700 rounded-xl py-2.5 text-sm font-medium">Cancel</button>
              <button onClick={save} disabled={loading || !name || !phone || !email || !salary}
                className="flex-1 bg-gray-900 text-white rounded-xl py-2.5 text-sm font-medium disabled:opacity-50">
                {loading ? 'Saving...' : 'Add Driver'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
