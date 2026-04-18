import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format } from 'date-fns'

export default async function AdminAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; driver?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { date: dateFilter, driver: driverFilter } = await searchParams
  const today = format(new Date(), 'yyyy-MM-dd')
  const activeDate = dateFilter ?? today

  let query = supabase
    .from('attendance')
    .select('*, drivers(name)')
    .eq('date', activeDate)
    .order('clock_in_at', { ascending: true })

  if (driverFilter) query = query.eq('driver_id', driverFilter)

  const { data: attendance } = await query
  const { data: drivers } = await supabase.from('drivers').select('id, name').eq('is_active', true).order('name')

  return (
    <div className="p-4 md:p-6 pb-20 md:pb-6">
      <h1 className="text-xl font-bold text-gray-900 mb-4">Attendance</h1>

      <form className="flex flex-wrap gap-2 mb-4">
        <input type="date" name="date" defaultValue={activeDate} max={today}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2" />
        <select name="driver" defaultValue={driverFilter ?? ''} className="text-sm border border-gray-300 rounded-lg px-3 py-2">
          <option value="">All Drivers</option>
          {(drivers ?? []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <button type="submit" className="text-sm bg-gray-800 text-white px-4 py-2 rounded-lg">Filter</button>
      </form>

      <p className="text-sm text-gray-500 mb-3">{(attendance ?? []).length} records for {format(new Date(activeDate), 'd MMM yyyy')}</p>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Driver</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Clock In</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Clock Out</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Hours</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">OT</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(attendance ?? []).map((a: any) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{a.drivers?.name}</td>
                  <td className="px-4 py-3 text-gray-700">{format(new Date(a.clock_in_at), 'h:mm a')}</td>
                  <td className="px-4 py-3 text-gray-500">{a.clock_out_at ? format(new Date(a.clock_out_at), 'h:mm a') : '—'}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{a.hours_worked?.toFixed(2) ?? '—'}</td>
                  <td className="px-4 py-3 text-orange-600">{(a.ot_hours ?? 0) > 0 ? `+${a.ot_hours.toFixed(2)}h` : '—'}</td>
                  <td className="px-4 py-3">
                    <a
                      href={`https://www.google.com/maps?q=${a.clock_in_lat},${a.clock_in_lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 text-xs underline"
                    >
                      📍 View
                    </a>
                  </td>
                </tr>
              ))}
              {!attendance?.length && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No attendance records</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
