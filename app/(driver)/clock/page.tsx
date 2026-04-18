'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { MapPin } from 'lucide-react'
import { useRouter } from 'next/navigation'

type AttendanceRecord = {
  id: string
  clock_in_at: string
  clock_out_at: string | null
  clock_in_lat: number
  clock_in_lng: number
  hours_worked: number | null
}

export default function ClockPage() {
  const router = useRouter()
  const supabase = createClient()
  const [attendance, setAttendance] = useState<AttendanceRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(new Date())
  const [driverId, setDriverId] = useState<string | null>(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      const { data: driver } = await supabase.from('drivers').select('id').eq('phone_number', user.phone ?? '').single()
      if (!driver) { setError('Driver account not found. Contact your manager.'); setLoading(false); return }
      setDriverId(driver.id)
      const today = format(new Date(), 'yyyy-MM-dd')
      const { data } = await supabase.from('attendance').select('*').eq('driver_id', driver.id).eq('date', today).maybeSingle()
      setAttendance(data ?? null)
      setLoading(false)
    }
    load()
  }, [])

  async function getLocation(): Promise<{ lat: number; lng: number }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) { reject(new Error('GPS not supported on this device')); return }
      navigator.geolocation.getCurrentPosition(
        pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        err => reject(new Error('Unable to get location. Please enable GPS.')),
        { timeout: 10000, enableHighAccuracy: true }
      )
    })
  }

  async function clockIn() {
    setActionLoading(true)
    setError('')
    try {
      const { lat, lng } = await getLocation()
      const now = new Date()
      const { data, error: err } = await supabase.from('attendance').insert({
        driver_id: driverId!,
        date: format(now, 'yyyy-MM-dd'),
        clock_in_at: now.toISOString(),
        clock_in_lat: lat,
        clock_in_lng: lng,
        is_public_holiday: false,
      }).select().single()
      if (err) throw new Error(err.message)
      setAttendance(data)
    } catch (e: any) {
      setError(e.message)
    }
    setActionLoading(false)
  }

  async function clockOut() {
    setActionLoading(true)
    setError('')
    try {
      const { lat, lng } = await getLocation()
      const outTime = new Date()
      const { data, error: err } = await supabase.from('attendance').update({
        clock_out_at: outTime.toISOString(),
        clock_out_lat: lat,
        clock_out_lng: lng,
      }).eq('id', attendance!.id).select().single()
      if (err) throw new Error(err.message)
      setAttendance(data)
    } catch (e: any) {
      setError(e.message)
    }
    setActionLoading(false)
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><div className="text-gray-400">Loading...</div></div>
  }

  const isClockedIn = !!attendance?.clock_in_at
  const isClockedOut = !!attendance?.clock_out_at

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        {/* Clock display */}
        <div className="mb-8">
          <p className="text-5xl font-mono font-bold text-gray-900">{format(now, 'HH:mm:ss')}</p>
          <p className="text-gray-500 mt-1">{format(now, 'EEEE, d MMMM yyyy')}</p>
        </div>

        {isClockedOut ? (
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="text-4xl mb-3">✅</div>
            <p className="font-semibold text-gray-800">Shift Complete</p>
            <p className="text-sm text-gray-500 mt-1">
              {format(new Date(attendance!.clock_in_at), 'h:mm a')} → {format(new Date(attendance!.clock_out_at!), 'h:mm a')}
            </p>
            <p className="text-sm font-medium text-blue-600 mt-1">
              {attendance?.hours_worked?.toFixed(2)} hours worked
            </p>
          </div>
        ) : isClockedIn ? (
          <div className="space-y-4">
            <div className="bg-green-50 rounded-2xl p-4 border border-green-200">
              <p className="text-green-700 font-semibold">Clocked in at {format(new Date(attendance!.clock_in_at), 'h:mm a')}</p>
              <div className="flex items-center justify-center gap-1 text-xs text-green-600 mt-1">
                <MapPin size={12} />
                <span>Location recorded</span>
              </div>
            </div>
            <button
              onClick={clockOut}
              disabled={actionLoading}
              className="w-full h-20 bg-red-500 text-white text-xl font-bold rounded-2xl shadow-lg active:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {actionLoading ? 'Getting GPS...' : '🏁 Clock Out'}
            </button>
          </div>
        ) : (
          <button
            onClick={clockIn}
            disabled={actionLoading}
            className="w-full h-24 bg-blue-600 text-white text-2xl font-bold rounded-2xl shadow-lg active:bg-blue-700 disabled:opacity-50 flex flex-col items-center justify-center"
          >
            {actionLoading ? (
              <span className="text-base">Getting GPS location...</span>
            ) : (
              <>
                <span>Clock In</span>
                <span className="text-sm font-normal opacity-80 mt-0.5">Tap to record location</span>
              </>
            )}
          </button>
        )}

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}
      </div>
    </div>
  )
}
