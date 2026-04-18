import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { formatMYR } from '@/lib/payroll'
import { Badge } from '@/components/ui/Badge'
import Link from 'next/link'
import DriverActions from './DriverActions'
import LeaveActions from './LeaveActions'

export default async function DriverProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { id } = await params
  const { data: driver } = await supabase.from('drivers').select('*').eq('id', id).single()
  if (!driver) notFound()

  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

  const [{ data: attendance }, { data: allowances }, { data: leaves }] = await Promise.all([
    supabase.from('attendance').select('*').eq('driver_id', id).order('date', { ascending: false }).limit(20),
    supabase.from('allowances').select('*').eq('driver_id', id).order('submitted_at', { ascending: false }).limit(20),
    supabase.from('leave_requests').select('*').eq('driver_id', id).order('date', { ascending: false }).limit(10),
  ])

  const TYPE_LABELS: Record<string, string> = {
    meal: 'Meal', overnight: 'Overnight', transport: 'Transport', handphone: 'Handphone', custom: 'Other'
  }

  return (
    <div className="p-4 md:p-6 pb-20 md:pb-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <Link href="/admin/drivers" className="text-xs text-gray-500 hover:text-blue-600 mb-1 block">← Back to Drivers</Link>
          <h1 className="text-xl font-bold text-gray-900">{driver.name}</h1>
          <p className="text-sm text-gray-500">{driver.phone_number}</p>
        </div>
        <DriverActions driver={driver} />
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-gray-100 p-3">
          <p className="text-xs text-gray-500">Monthly Salary</p>
          <p className="font-bold text-gray-900 text-lg">{formatMYR(driver.monthly_salary)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3">
          <p className="text-xs text-gray-500">Status</p>
          <span className={`text-sm font-medium px-2 py-0.5 rounded-full ${driver.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
            {driver.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Leave requests */}
      {leaves && leaves.length > 0 && (
        <div className="mb-4">
          <h2 className="font-semibold text-gray-800 mb-2">Leave Requests</h2>
          <div className="space-y-2">
            {leaves.map(l => (
              <div key={l.id} className="bg-white rounded-xl px-4 py-3 border border-gray-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">{format(new Date(l.date), 'd MMM yyyy')}</p>
                  {l.reason && <p className="text-xs text-gray-500">{l.reason}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={l.status as 'pending' | 'approved' | 'rejected'}>{l.status}</Badge>
                  {l.status === 'pending' && <LeaveActions leaveId={l.id} />}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attendance */}
      <h2 className="font-semibold text-gray-800 mb-2">Recent Attendance</h2>
      <div className="space-y-2 mb-4">
        {(attendance ?? []).map(a => (
          <div key={a.id} className="bg-white rounded-xl px-4 py-3 border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-800">{format(new Date(a.date), 'EEE, d MMM')}</p>
              <p className="text-xs text-gray-500">
                {format(new Date(a.clock_in_at), 'h:mm a')}
                {a.clock_out_at ? ` → ${format(new Date(a.clock_out_at), 'h:mm a')}` : ' (in)'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold">{a.hours_worked?.toFixed(2) ?? '—'}h</p>
              {(a.ot_hours ?? 0) > 0 && <p className="text-xs text-orange-600">+{a.ot_hours?.toFixed(2)}h OT</p>}
            </div>
          </div>
        ))}
        {!attendance?.length && <p className="text-sm text-gray-400">No attendance records</p>}
      </div>

      {/* Allowances */}
      <h2 className="font-semibold text-gray-800 mb-2">Recent Claims</h2>
      <div className="space-y-2">
        {(allowances ?? []).map(a => (
          <div key={a.id} className="bg-white rounded-xl px-4 py-3 border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-800">{TYPE_LABELS[a.type] ?? a.type} · {formatMYR(a.amount)}</p>
              <p className="text-xs text-gray-400">{format(new Date(a.date), 'd MMM yyyy')}</p>
            </div>
            <Badge variant={a.status as 'approved' | 'rejected'}>{a.status}</Badge>
          </div>
        ))}
        {!allowances?.length && <p className="text-sm text-gray-400">No claims</p>}
      </div>
    </div>
  )
}
