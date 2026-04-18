import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { formatMYR } from '@/lib/payroll'
import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'

export default async function AdminOverview() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const today = format(new Date(), 'yyyy-MM-dd')
  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

  const [
    { data: allDrivers },
    { data: todayAtt },
    { data: pendingLeaves },
    { data: recentAllowances },
    { data: monthOT },
    { data: monthAllowances },
  ] = await Promise.all([
    supabase.from('drivers').select('id, name').eq('is_active', true),
    supabase.from('attendance').select('driver_id, clock_in_at, clock_out_at').eq('date', today),
    supabase.from('leave_requests').select('id, driver_id, date, drivers(name)').eq('status', 'pending').limit(5),
    supabase.from('allowances').select('id, driver_id, amount, type, status, submitted_at, drivers(name)').order('submitted_at', { ascending: false }).limit(8),
    supabase.from('attendance').select('ot_hours').gte('date', monthStart).lte('date', monthEnd),
    supabase.from('allowances').select('amount').eq('status', 'approved').gte('date', monthStart).lte('date', monthEnd),
  ])

  const totalDrivers = allDrivers?.length ?? 0
  const clockedInIds = new Set((todayAtt ?? []).filter(a => a.clock_in_at).map(a => a.driver_id))
  const clockedIn = clockedInIds.size
  const totalOTHours = (monthOT ?? []).reduce((s, a) => s + (a.ot_hours ?? 0), 0)
  const totalAllowances = (monthAllowances ?? []).reduce((s, a) => s + a.amount, 0)

  const driversNotIn = (allDrivers ?? []).filter(d => !clockedInIds.has(d.id))

  return (
    <div className="p-4 md:p-6 pb-20 md:pb-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Overview</h1>
        <p className="text-sm text-gray-500">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Clocked In Today" value={`${clockedIn} / ${totalDrivers}`} color="text-green-600" />
        <StatCard label="Not In Yet" value={String(driversNotIn.length)} color="text-orange-500" />
        <StatCard label="OT This Month" value={`${totalOTHours.toFixed(1)}h`} color="text-blue-600" />
        <StatCard label="Allowances Paid" value={formatMYR(totalAllowances)} color="text-purple-600" small />
      </div>

      {/* Today's attendance */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm mb-4 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Today's Attendance</h2>
          <Link href="/admin/attendance" className="text-xs text-blue-600">View all →</Link>
        </div>
        <div className="divide-y divide-gray-50">
          {(todayAtt ?? []).slice(0, 8).map(a => {
            const driver = allDrivers?.find(d => d.id === a.driver_id)
            return (
              <div key={a.driver_id} className="px-4 py-2.5 flex items-center justify-between">
                <p className="text-sm font-medium text-gray-800">{driver?.name ?? 'Unknown'}</p>
                <div className="text-right">
                  <p className="text-xs text-gray-500">{format(new Date(a.clock_in_at), 'h:mm a')}</p>
                  {a.clock_out_at
                    ? <p className="text-xs text-gray-400">out {format(new Date(a.clock_out_at), 'h:mm a')}</p>
                    : <Badge variant="approved" className="text-[10px] px-1.5 py-0">In</Badge>}
                </div>
              </div>
            )
          })}
          {!todayAtt?.length && <p className="px-4 py-3 text-sm text-gray-400">No one has clocked in yet</p>}
        </div>
        {driversNotIn.length > 0 && (
          <div className="px-4 py-3 bg-orange-50 border-t border-orange-100">
            <p className="text-xs font-medium text-orange-700 mb-1">Not clocked in: {driversNotIn.length} drivers</p>
            <p className="text-xs text-orange-600">{driversNotIn.slice(0, 5).map(d => d.name).join(', ')}{driversNotIn.length > 5 ? ` +${driversNotIn.length - 5} more` : ''}</p>
          </div>
        )}
      </div>

      {/* Pending leaves */}
      {pendingLeaves && pendingLeaves.length > 0 && (
        <div className="bg-white rounded-xl border border-yellow-200 shadow-sm mb-4 overflow-hidden">
          <div className="px-4 py-3 border-b border-yellow-100 bg-yellow-50">
            <h2 className="font-semibold text-yellow-800">Leave Requests Pending ({pendingLeaves.length})</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {pendingLeaves.map((l: any) => (
              <div key={l.id} className="px-4 py-2.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">{l.drivers?.name}</p>
                  <p className="text-xs text-gray-500">{format(new Date(l.date), 'd MMM yyyy')}</p>
                </div>
                <Link href={`/admin/drivers/${l.driver_id}`} className="text-xs text-blue-600 underline">Review</Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent allowances */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Recent Allowance Claims</h2>
          <Link href="/admin/allowances" className="text-xs text-blue-600">Review all →</Link>
        </div>
        <div className="divide-y divide-gray-50">
          {(recentAllowances ?? []).slice(0, 5).map((a: any) => (
            <div key={a.id} className="px-4 py-2.5 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-800">{a.drivers?.name}</p>
                <p className="text-xs text-gray-500">{a.type} · {formatMYR(a.amount)}</p>
              </div>
              <Badge variant={a.status as 'approved' | 'rejected'}>{a.status}</Badge>
            </div>
          ))}
          {!recentAllowances?.length && <p className="px-4 py-3 text-sm text-gray-400">No claims yet</p>}
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, color, small }: { label: string; value: string; color: string; small?: boolean }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3">
      <p className={`font-bold ${small ? 'text-base' : 'text-2xl'} ${color}`}>{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  )
}
