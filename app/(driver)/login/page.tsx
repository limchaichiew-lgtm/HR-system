'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Step = 'phone' | 'otp'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function sendOTP() {
    setLoading(true)
    setError('')
    const formatted = phone.startsWith('+') ? phone : `+60${phone.replace(/^0/, '')}`
    const { error } = await supabase.auth.signInWithOtp({ phone: formatted })
    if (error) { setError(error.message) } else { setStep('otp') }
    setLoading(false)
  }

  async function verifyOTP() {
    setLoading(true)
    setError('')
    const formatted = phone.startsWith('+') ? phone : `+60${phone.replace(/^0/, '')}`
    const { error } = await supabase.auth.verifyOtp({ phone: formatted, token: otp, type: 'sms' })
    if (error) { setError(error.message) } else { router.push('/') }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">🚚</div>
          <h1 className="text-2xl font-bold text-gray-900">Driver Login</h1>
          <p className="text-gray-500 text-sm mt-1">Enter your mobile number to continue</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {step === 'phone' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">+60</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="12-3456789"
                    className="flex-1 rounded-r-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    onKeyDown={e => e.key === 'Enter' && sendOTP()}
                  />
                </div>
              </div>
              {error && <p className="text-red-600 text-sm">{error}</p>}
              <button
                onClick={sendOTP}
                disabled={loading || !phone}
                className="w-full bg-blue-600 text-white rounded-lg py-3 font-medium disabled:opacity-50 active:bg-blue-700"
              >
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">OTP sent to <strong>{phone}</strong></p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-center text-2xl tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyDown={e => e.key === 'Enter' && verifyOTP()}
                />
              </div>
              {error && <p className="text-red-600 text-sm">{error}</p>}
              <button
                onClick={verifyOTP}
                disabled={loading || otp.length < 6}
                className="w-full bg-blue-600 text-white rounded-lg py-3 font-medium disabled:opacity-50 active:bg-blue-700"
              >
                {loading ? 'Verifying...' : 'Verify & Login'}
              </button>
              <button onClick={() => setStep('phone')} className="w-full text-sm text-gray-500 underline">
                Change number
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
