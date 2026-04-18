import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay } from 'date-fns'

export default async function AttendancePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: driver } = await supabase.from('drivers').select('id').eq('phone_number', user.phone ?? '').single()
  const monthStart = startOfMonth(new Date())
  const monthEnd = endOfMonth(new Date())

  const { data: attendance } = await supabase
    .from('attendance')
    .select('date, clock_in_at, clock_out_at, hours_worked, ot_hours')
    .eq('driver_id', driver?.id ?? '')
    .gte('date', format(monthStart, 'yyyy-MM-dd'))
    .lte('date', format(monthEnd, 'yyyy-MM-dd'))

  const { data: leaves } = await supabase
    .from('leave_requests')
    .select('date, status')
    .eq('driver_id', driver?.id ?? '')
    .gte('date', format(monthStart, 'yyyy-MM-dd'))
    .lte('date', format(monthEnd, 'yyyy-MM-dd'))

  const attMap = new Map((attendance ?? []).map(a => [a.date, a]))
  const leaveMap = new Map((leaves ?? []).map(l => [l.date, l]))
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  function dayStatus(dateStr: string) {
    if (attMap.has(dateStr)) return 'present'
    if (leaveMap.get(dateStr)?.status === 'approved') return 'leave'
    const dow = getDay(new Date(dateStr))
    if (dow === 0) return 'sunday'
    return 'absent'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 px-4 py-4">
        <h1 className="font-semibold text-gray-900">Attendance</h1>
        <p className="text-sm text-gray-500">{format(new Date(), 'MMMM yyyy')}</p>
      </div>

      <div className="px-4 py-4">
        {/* Legend */}
        <div className="flex gap-4 text-xs mb-4">
          {[['bg-green-500', 'Present'], ['bg-red-200', 'Absent'], ['bg-blue-200', 'Leave'], ['bg-gray-100', 'Sunday']].map(([cls, label]) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className={`w-3 h-3 rounded-full ${cls}`} />
              <span className="text-gray-600">{label}</span>
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="grid grid-cols-7 border-b border-gray-100">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-center text-xs font-medium text-gray-400 py-2">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {/* Offset for first day */}
            {Array.from({ length: getDay(monthStart) }).map((_, i) => <div key={`e${i}`} />)}
            {days.map(day => {
              const str = format(day, 'yyyy-MM-dd')
              const status = dayStatus(str)
              const att = attMap.get(str)
              const bgCls = {
                present: 'bg-green-50',
                absent: 'bg-red-50',
                leave: 'bg-blue-50',
                sunday: 'bg-gray-50',
              }[status]
              const dotCls = {
                present: 'bg-green-500',
                absent: 'bg-red-300',
                leave: 'bg-blue-400',
                sunday: 'bg-gray-200',
              }[status]
              const today = format(new Date(), 'yyyy-MM-dd') === str
              return (
                <div key={str} className={`${bgCls} border-b border-r border-gray-50 p-1.5 min-h-[52px] ${today ? 'ring-1 ring-inset ring-blue-400' : ''}`}>
                  <p className={`text-xs font-medium ${today ? 'text-blue-600' : 'text-gray-600'}`}>{format(day, 'd')}</p>
                  <div className={`w-2 h-2 rounded-full mt-0.5 ${dotCls}`} />
                  {att?.hours_worked && <p className="text-[9px] text-gray-400 mt-0.5">{att.hours_worked.toFixed(1)}h</p>}
                </div>
              )
            })}
          </div>
        </div>

        {/* Daily detail list */}
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mt-5 mb-3">Details</h2>
        <div className="space-y-2">
          {(attendance ?? []).map(a => (
            <div key={a.date} className="bg-white rounded-xl px-4 py-3 border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-800">{format(new Date(a.date), 'EEE, d MMM')}</p>
                <p className="text-xs text-gray-500">
                  {format(new Date(a.clock_in_at), 'h:mm a')}
                  {a.clock_out_at ? ` → ${format(new Date(a.clock_out_at), 'h:mm a')}` : ' (still in)'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-800">{a.hours_worked?.toFixed(1)}h</p>
                {(a.ot_hours ?? 0) > 0 && <p className="text-xs text-orange-600">+{a.ot_hours?.toFixed(1)}h OT</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
