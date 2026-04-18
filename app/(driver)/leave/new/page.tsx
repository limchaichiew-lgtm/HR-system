'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function NewLeavePage() {
  const router = useRouter()
  const supabase = createClient()
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    setLoading(true)
    setError('')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not logged in')
      const { data: driver } = await supabase.from('drivers').select('id').eq('phone_number', user.phone ?? '').single()
      if (!driver) throw new Error('Driver not found')
      const { error: err } = await supabase.from('leave_requests').insert({
        driver_id: driver.id,
        date,
        type: 'unpaid',
        reason: reason || null,
        status: 'pending',
      })
      if (err) throw new Error(err.message)
      router.push('/')
    } catch (e: any) {
      setError(e.message)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 px-4 py-4 flex items-center gap-3">
        <Link href="/" className="text-gray-500"><ArrowLeft size={20} /></Link>
        <h1 className="font-semibold text-gray-900">Request Unpaid Leave</h1>
      </div>

      <div className="px-4 py-6 space-y-5">
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
          <p className="text-sm text-yellow-800">
            ⚠️ Unpaid leave will be deducted from your monthly salary. Your manager must approve it.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Leave Date</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Reason (optional)</label>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="e.g. Personal matter, medical appointment..."
            rows={4}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          onClick={submit}
          disabled={loading || !date}
          className="w-full bg-blue-600 text-white rounded-xl py-3.5 font-semibold disabled:opacity-50 active:bg-blue-700"
        >
          {loading ? 'Submitting...' : 'Submit Leave Request'}
        </button>
      </div>
    </div>
  )
}
