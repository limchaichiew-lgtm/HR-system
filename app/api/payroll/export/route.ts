import { NextRequest, NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { formatMYR } from '@/lib/payroll'
import { createClient } from '@/lib/supabase/server'

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

export async function POST(request: NextRequest) {
  // Verify the caller is an authenticated admin
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { data: admin } = await supabase.from('admins').select('id').eq('id', user.id).single()
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { rows, month, year, monthLabel, format } = body

  if (format === 'excel') {
    return exportExcel(rows, monthLabel)
  } else if (format === 'pdf') {
    return exportPDF(rows, monthLabel, month, year)
  }

  return NextResponse.json({ error: 'Unknown format' }, { status: 400 })
}

function exportExcel(rows: any[], monthLabel: string) {
  const data = [
    ['Driver HR System — Payroll Report', monthLabel],
    [],
    ['Driver Name', 'Base Salary', 'Leave Deduction', 'OT Hours', 'OT Pay', 'Allowances', 'Gross Pay'],
    ...rows.map((r: any) => [
      r.driver.name,
      r.result.base_salary,
      r.result.leave_deduction,
      r.result.ot_hours,
      r.result.ot_amount,
      r.result.allowances_total,
      r.result.gross_pay,
    ]),
    [],
    [
      'TOTAL',
      rows.reduce((s: number, r: any) => s + r.result.base_salary, 0),
      rows.reduce((s: number, r: any) => s + r.result.leave_deduction, 0),
      rows.reduce((s: number, r: any) => s + r.result.ot_hours, 0),
      rows.reduce((s: number, r: any) => s + r.result.ot_amount, 0),
      rows.reduce((s: number, r: any) => s + r.result.allowances_total, 0),
      rows.reduce((s: number, r: any) => s + r.result.gross_pay, 0),
    ],
  ]

  const ws = XLSX.utils.aoa_to_sheet(data)
  ws['!cols'] = [{ wch: 25 }, { wch: 14 }, { wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 14 }]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Payroll')

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="payroll.xlsx"`,
    },
  })
}

function exportPDF(rows: any[], monthLabel: string, month: number, year: number) {
  const totalGross = rows.reduce((s: number, r: any) => s + r.result.gross_pay, 0)

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: Arial, sans-serif; font-size: 12px; color: #111; margin: 40px; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  .sub { color: #666; font-size: 13px; margin-bottom: 24px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #f5f5f5; text-align: left; padding: 8px 10px; font-size: 11px; color: #555; border-bottom: 2px solid #ddd; }
  td { padding: 8px 10px; border-bottom: 1px solid #eee; }
  .right { text-align: right; }
  .red { color: #dc2626; }
  .orange { color: #ea580c; }
  .blue { color: #2563eb; }
  .bold { font-weight: bold; }
  tfoot td { background: #f5f5f5; font-weight: bold; border-top: 2px solid #ccc; }
  .total-row td { background: #eef2ff; font-weight: bold; font-size: 13px; }
</style>
</head>
<body>
<h1>Payroll Report</h1>
<div class="sub">${escapeHtml(monthLabel)} &nbsp;·&nbsp; ${rows.length} drivers &nbsp;·&nbsp; Total: <strong>${formatMYR(totalGross)}</strong></div>
<table>
  <thead>
    <tr>
      <th>Driver</th>
      <th class="right">Base Salary</th>
      <th class="right">Leave Deduct</th>
      <th class="right">OT Hours</th>
      <th class="right">OT Pay</th>
      <th class="right">Allowances</th>
      <th class="right">Gross Pay</th>
    </tr>
  </thead>
  <tbody>
    ${rows.map((r: any) => `<tr>
      <td class="bold">${escapeHtml(r.driver.name)}</td>
      <td class="right">${formatMYR(r.result.base_salary)}</td>
      <td class="right red">${r.result.leave_deduction > 0 ? `-${formatMYR(r.result.leave_deduction)}` : '—'}</td>
      <td class="right">${r.result.ot_hours.toFixed(2)}h</td>
      <td class="right orange">${r.result.ot_amount > 0 ? formatMYR(r.result.ot_amount) : '—'}</td>
      <td class="right blue">${r.result.allowances_total > 0 ? formatMYR(r.result.allowances_total) : '—'}</td>
      <td class="right bold">${formatMYR(r.result.gross_pay)}</td>
    </tr>`).join('')}
  </tbody>
  <tfoot>
    <tr class="total-row">
      <td>TOTAL</td>
      <td class="right">${formatMYR(rows.reduce((s: number, r: any) => s + r.result.base_salary, 0))}</td>
      <td class="right red">-${formatMYR(rows.reduce((s: number, r: any) => s + r.result.leave_deduction, 0))}</td>
      <td class="right">${rows.reduce((s: number, r: any) => s + r.result.ot_hours, 0).toFixed(2)}h</td>
      <td class="right orange">${formatMYR(rows.reduce((s: number, r: any) => s + r.result.ot_amount, 0))}</td>
      <td class="right blue">${formatMYR(rows.reduce((s: number, r: any) => s + r.result.allowances_total, 0))}</td>
      <td class="right">${formatMYR(totalGross)}</td>
    </tr>
  </tfoot>
</table>
<p style="margin-top:32px; color:#999; font-size:10px;">Generated ${new Date().toLocaleString('en-MY')}</p>
</body>
</html>`

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `attachment; filename="payroll.html"`,
    },
  })
}
