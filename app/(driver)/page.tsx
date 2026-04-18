import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { formatMYR } from '@/lib/payroll'
import { Clock, FileText, Calendar, ChevronRight } from 'lucide-react'

export default async function DriverHome() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: driver } = await supabase
    .from('drivers')
    .select('*')
    .eq('phone_number', user.phone ?? '')
    .single()

  const today = format(new Date(), 'yyyy-MM-dd')
  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

  const [{ data: todayAttendance }, { data: monthAttendance }, { data: monthAllowances }] = await Promise.all([
    supabase.from('attendance').select('*').eq('driver_id', driver?.id ?? '').eq('date', today).maybeSingle(),
    supabase.from('attendance').select('ot_hours').eq('driver_id', driver?.id ?? '').gte('date', monthStart).lte('date', monthEnd),
    supabase.from('allowances').select('amount').eq('driver_id', driver?.id ?? '').eq('status', 'approved').gte('date', monthStart).lte('date', monthEnd),
  ])

  const totalOT = (monthAttendance ?? []).reduce((s, a) => s + (a.ot_hours ?? 0), 0)
  const totalAllowances = (monthAllowances ?? []).reduce((s, a) => s + a.amount, 0)
  const daysPresent = (monthAttendance ?? []).length

  const clockedIn = !!todayAttendance?.clock_in_at
  const clockedOut = !!todayAttendance?.clock_out_at

  return (
    <div className="px-4 pt-8 pb-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-gray-500 text-sm">{format(new Date(), 'EEEE, d MMM yyyy')}</p>
          <h1 className="text-xl font-bold text-gray-900">Hi, {driver?.name ?? 'Driver'} 👋</h1>
        </div>
      </div>

      {/* Today's status */}
      <div className={`rounded-2xl p-4 mb-4 ${clockedOut ? 'bg-gray-100' : clockedIn ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Today</p>
        {clockedOut ? (
          <p className="font-semibold text-gray-700">Shift complete ✓ ({todayAttendance?.hours_worked?.toFixed(1)}h worked)</p>
        ) : clockedIn ? (
          <p className="font-semibold text-green-700">Clocked in at {format(new Date(todayAttendance!.clock_in_at), 'h:mm a')}</p>
        ) : (
          <p className="font-semibold text-yellow-700">Not clocked in yet</p>
        )}
        {!clockedOut && (
          <Link href="/clock" className="mt-2 inline-block text-sm font-medium text-blue-600 underline">
            {clockedIn ? 'Clock out →' : 'Clock in now →'}
          </Link>
        )}
      </div>

      {/* Month summary */}
      <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">{format(new Date(), 'MMMM')} Summary</h2>
      <div className="grid grid-cols-3 gap-3 mb-6">
        <StatCard label="Days In" value={String(daysPresent)} icon={<Calendar size={16} />} />
        <StatCard label="OT Hours" value={totalOT.toFixed(1)} icon={<Clock size={16} />} />
        <StatCard label="Allowances" value={formatMYR(totalAllowances)} icon={<FileText size={16} />} small />
      </div>

      {/* Quick actions */}
      <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Quick Actions</h2>
      <div className="space-y-2">
        <ActionLink href="/allowances/new" label="Submit Allowance Claim" sub="Meal, transport, overnight & more" />
        <ActionLink href="/leave/new" label="Request Unpaid Leave" sub="Submit a leave date" />
        <ActionLink href="/attendance" label="View Attendance" sub="This month's calendar" />
      </div>
    </div>
  )
}

function StatCard({ label, value, icon, small }: { label: string; value: string; icon: React.ReactNode; small?: boolean }) {
  return (
    <div className="bg-white rounded-xl p-3 border border-gray-100 shadow-sm">
      <div className="text-gray-400 mb-1">{icon}</div>
      <p className={`font-bold text-gray-900 ${small ? 'text-sm' : 'text-lg'}`}>{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  )
}

function ActionLink({ href, label, sub }: { href: string; label: string; sub: string }) {
  return (
    <Link href={href} className="flex items-center justify-between bg-white rounded-xl px-4 py-3.5 border border-gray-100 shadow-sm active:bg-gray-50">
      <div>
        <p className="font-medium text-gray-900 text-sm">{label}</p>
        <p className="text-xs text-gray-500">{sub}</p>
      </div>
      <ChevronRight size={16} className="text-gray-400" />
    </Link>
  )
}
