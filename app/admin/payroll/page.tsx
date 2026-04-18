import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { calculatePayroll, formatMYR, countWorkingDays } from '@/lib/payroll'
import PayrollActions from './PayrollActions'

export default async function AdminPayrollPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; year?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const params = await searchParams
  const now = new Date()
  const selectedYear = parseInt(params.year ?? String(now.getFullYear()))
  const selectedMonth = parseInt(params.month ?? String(now.getMonth() + 1))

  const monthStart = format(startOfMonth(new Date(selectedYear, selectedMonth - 1)), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date(selectedYear, selectedMonth - 1)), 'yyyy-MM-dd')

  const [{ data: drivers }, { data: publicHolidays }] = await Promise.all([
    supabase.from('drivers').select('*').eq('is_active', true).order('name'),
    supabase.from('public_holidays').select('date').gte('date', monthStart).lte('date', monthEnd),
  ])

  const phDates = (publicHolidays ?? []).map(h => h.date)

  // Load all attendance, allowances, leaves for the month in bulk
  const driverIds = (drivers ?? []).map(d => d.id)

  const [{ data: allAtt }, { data: allAllowances }, { data: allLeaves }] = await Promise.all([
    supabase.from('attendance').select('*').in('driver_id', driverIds.length ? driverIds : ['none']).gte('date', monthStart).lte('date', monthEnd),
    supabase.from('allowances').select('*').in('driver_id', driverIds.length ? driverIds : ['none']).gte('date', monthStart).lte('date', monthEnd),
    supabase.from('leave_requests').select('*').in('driver_id', driverIds.length ? driverIds : ['none']).gte('date', monthStart).lte('date', monthEnd).eq('status', 'approved'),
  ])

  // Check existing payroll run status
  const { data: existingRuns } = await supabase
    .from('payroll_runs')
    .select('driver_id, status, id')
    .in('driver_id', driverIds.length ? driverIds : ['none'])
    .eq('month', selectedMonth)
    .eq('year', selectedYear)

  const runMap = new Map((existingRuns ?? []).map(r => [r.driver_id, r]))
  const isFinalized = (existingRuns ?? []).some(r => r.status === 'finalized')

  // Calculate payroll for each driver
  const rows = (drivers ?? []).map(driver => {
    const att = (allAtt ?? []).filter(a => a.driver_id === driver.id)
    const allowances = (allAllowances ?? []).filter(a => a.driver_id === driver.id)
    const leaves = (allLeaves ?? []).filter(l => l.driver_id === driver.id)
    const result = calculatePayroll(driver.monthly_salary, selectedYear, selectedMonth, att, allowances, leaves, phDates)
    return { driver, result, run: runMap.get(driver.id) }
  })

  const totalGross = rows.reduce((s, r) => s + r.result.gross_pay, 0)
  const workingDays = countWorkingDays(selectedYear, selectedMonth, phDates)

  const monthLabel = format(new Date(selectedYear, selectedMonth - 1), 'MMMM yyyy')

  return (
    <div className="p-4 md:p-6 pb-20 md:pb-6">
      <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Payroll</h1>
          <p className="text-sm text-gray-500">{monthLabel} · {workingDays} working days · {phDates.length} PH</p>
        </div>
        <PayrollActions
          rows={rows.map(r => ({ driver: r.driver, result: r.result }))}
          month={selectedMonth}
          year={selectedYear}
          isFinalized={isFinalized}
          monthLabel={monthLabel}
        />
      </div>

      {/* Month selector */}
      <form className="flex gap-2 mb-4">
        <select name="month" defaultValue={selectedMonth} className="text-sm border border-gray-300 rounded-lg px-3 py-2">
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>{format(new Date(2024, i), 'MMMM')}</option>
          ))}
        </select>
        <select name="year" defaultValue={selectedYear} className="text-sm border border-gray-300 rounded-lg px-3 py-2">
          {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <button type="submit" className="text-sm bg-gray-800 text-white px-4 py-2 rounded-lg">View</button>
      </form>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <SumCard label="Total Payroll" value={formatMYR(totalGross)} />
        <SumCard label="Drivers" value={String(rows.length)} />
        <SumCard label="Total OT" value={`${rows.reduce((s, r) => s + r.result.ot_hours, 0).toFixed(1)}h`} />
        <SumCard label="Total Allowances" value={formatMYR(rows.reduce((s, r) => s + r.result.allowances_total, 0))} />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="bg-gray-50 border-b border-gray-100 text-xs">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Driver</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Base Salary</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Leave Deduct</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">OT Hours</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">OT Pay</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Allowances</th>
                <th className="text-right px-4 py-3 font-medium text-gray-900 bg-gray-100">Gross Pay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map(({ driver, result }) => (
                <tr key={driver.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{driver.name}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatMYR(result.base_salary)}</td>
                  <td className="px-4 py-3 text-right text-red-600">
                    {result.leave_deduction > 0 ? `-${formatMYR(result.leave_deduction)}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{result.ot_hours.toFixed(2)}h</td>
                  <td className="px-4 py-3 text-right text-orange-600">
                    {result.ot_amount > 0 ? formatMYR(result.ot_amount) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-blue-600">
                    {result.allowances_total > 0 ? formatMYR(result.allowances_total) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900 bg-gray-50">{formatMYR(result.gross_pay)}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No active drivers</td></tr>
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot className="border-t-2 border-gray-200 bg-gray-50 text-xs font-semibold">
                <tr>
                  <td className="px-4 py-3 text-gray-700">TOTAL</td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatMYR(rows.reduce((s, r) => s + r.result.base_salary, 0))}</td>
                  <td className="px-4 py-3 text-right text-red-600">-{formatMYR(rows.reduce((s, r) => s + r.result.leave_deduction, 0))}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{rows.reduce((s, r) => s + r.result.ot_hours, 0).toFixed(2)}h</td>
                  <td className="px-4 py-3 text-right text-orange-600">{formatMYR(rows.reduce((s, r) => s + r.result.ot_amount, 0))}</td>
                  <td className="px-4 py-3 text-right text-blue-600">{formatMYR(rows.reduce((s, r) => s + r.result.allowances_total, 0))}</td>
                  <td className="px-4 py-3 text-right text-gray-900 bg-gray-100">{formatMYR(totalGross)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  )
}

function SumCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-bold text-gray-900 mt-0.5">{value}</p>
    </div>
  )
}
