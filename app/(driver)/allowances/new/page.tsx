'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import type { AllowanceType } from '@/lib/supabase/types'

const ALLOWANCE_TYPES: { value: AllowanceType; label: string; placeholder: string }[] = [
  { value: 'meal', label: 'Meal', placeholder: 'e.g. Lunch during outstation' },
  { value: 'overnight', label: 'Overnight / Outstation', placeholder: 'e.g. Hotel stay in Johor' },
  { value: 'transport', label: 'Transport / Toll / Parking', placeholder: 'e.g. Toll charges north-south' },
  { value: 'handphone', label: 'Handphone Allowance', placeholder: 'Monthly phone top-up' },
  { value: 'custom', label: 'Other', placeholder: 'Describe your claim' },
]

export default function NewAllowancePage() {
  const router = useRouter()
  const supabase = createClient()
  const [type, setType] = useState<AllowanceType>('meal')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [description, setDescription] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    setLoading(true)
    setError('')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not logged in')
      const { data: driver } = await supabase.from('drivers').select('id').eq('phone_number', user.phone ?? '').single()
      if (!driver) throw new Error('Driver account not found')

      let receiptUrl: string | null = null
      if (receipt) {
        const safeExt = receipt.name.replace(/[^a-zA-Z0-9.]/g, '').split('.').pop() ?? 'bin'
        const path = `receipts/${driver.id}/${Date.now()}.${safeExt}`
        const { error: uploadErr } = await supabase.storage.from('receipts').upload(path, receipt)
        if (uploadErr) throw new Error('Failed to upload receipt')
        const { data: { publicUrl } } = supabase.storage.from('receipts').getPublicUrl(path)
        receiptUrl = publicUrl
      }

      const { error: insertErr } = await supabase.from('allowances').insert({
        driver_id: driver.id,
        date,
        type,
        description: description || null,
        amount: parseFloat(amount),
        receipt_url: receiptUrl,
        status: 'approved',
      })
      if (insertErr) throw new Error(insertErr.message)
      router.push('/allowances')
    } catch (e: any) {
      setError(e.message)
    }
    setLoading(false)
  }

  const currentType = ALLOWANCE_TYPES.find(t => t.value === type)!

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 px-4 py-4 flex items-center gap-3">
        <Link href="/allowances" className="text-gray-500"><ArrowLeft size={20} /></Link>
        <h1 className="font-semibold text-gray-900">Submit Allowance</h1>
      </div>

      <div className="px-4 py-4 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Type</label>
          <div className="grid grid-cols-2 gap-2">
            {ALLOWANCE_TYPES.map(t => (
              <button
                key={t.value}
                onClick={() => setType(t.value)}
                className={`text-left px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                  type === t.value ? 'bg-blue-50 border-blue-400 text-blue-700' : 'bg-white border-gray-200 text-gray-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Amount (RM)</label>
          <input
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Date</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            max={format(new Date(), 'yyyy-MM-dd')}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Description {type === 'custom' && <span className="text-red-500">*</span>}
          </label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder={currentType.placeholder}
            rows={3}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Receipt (optional)</label>
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={e => setReceipt(e.target.files?.[0] ?? null)}
            className="w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-medium"
          />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          onClick={submit}
          disabled={loading || !amount || (type === 'custom' && !description)}
          className="w-full bg-blue-600 text-white rounded-xl py-3.5 font-semibold disabled:opacity-50 active:bg-blue-700"
        >
          {loading ? 'Submitting...' : 'Submit Claim'}
        </button>
      </div>
    </div>
  )
}
