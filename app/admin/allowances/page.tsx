import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format } from 'date-fns'
import { formatMYR } from '@/lib/payroll'
import { Badge } from '@/components/ui/Badge'
import RejectButton from './RejectButton'

export default async function AdminAllowancesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; driver?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { status, driver: driverFilter } = await searchParams

  let query = supabase
    .from('allowances')
    .select('*, drivers(name)')
    .order('submitted_at', { ascending: false })
    .limit(100)

  if (status === 'approved' || status === 'rejected') query = query.eq('status', status)
  if (driverFilter) query = query.eq('driver_id', driverFilter)

  const { data: allowances } = await query
  const { data: drivers } = await supabase.from('drivers').select('id, name').eq('is_active', true).order('name')

  const TYPE_LABELS: Record<string, string> = {
    meal: 'Meal', overnight: 'Overnight', transport: 'Transport', handphone: 'Handphone', custom: 'Other'
  }

  return (
    <div className="p-4 md:p-6 pb-20 md:pb-6">
      <h1 className="text-xl font-bold text-gray-900 mb-4">Allowance Claims</h1>

      {/* Filters */}
      <form className="flex flex-wrap gap-2 mb-4">
        <select name="status" defaultValue={status ?? ''} className="text-sm border border-gray-300 rounded-lg px-3 py-2">
          <option value="">All Status</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select name="driver" defaultValue={driverFilter ?? ''} className="text-sm border border-gray-300 rounded-lg px-3 py-2">
          <option value="">All Drivers</option>
          {(drivers ?? []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <button type="submit" className="text-sm bg-gray-800 text-white px-4 py-2 rounded-lg">Filter</button>
      </form>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Driver</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Amount</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(allowances ?? []).map((a: any) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{a.drivers?.name}</td>
                  <td className="px-4 py-3 text-gray-600">{TYPE_LABELS[a.type] ?? a.type}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{formatMYR(a.amount)}</td>
                  <td className="px-4 py-3 text-gray-500">{format(new Date(a.date), 'd MMM yyyy')}</td>
                  <td className="px-4 py-3">
                    <Badge variant={a.status as 'approved' | 'rejected'}>{a.status}</Badge>
                    {a.rejection_reason && <p className="text-xs text-red-500 mt-0.5">{a.rejection_reason}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {a.status === 'approved' && <RejectButton allowanceId={a.id} />}
                    {a.status === 'rejected' && (
                      <form action={`/api/allowances/${a.id}/approve`} method="POST">
                        <button type="submit" className="text-xs text-green-600 underline">Un-reject</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
              {!allowances?.length && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No claims found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
