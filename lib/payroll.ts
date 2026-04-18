import { getDaysInMonth, getDay, isWeekend } from 'date-fns'

export interface AttendanceRow {
  date: string
  clock_in_at: string
  clock_out_at: string | null
  is_public_holiday: boolean
  hours_worked: number | null
  ot_hours: number | null
}

export interface AllowanceRow {
  amount: number
  status: string
}

export interface LeaveRow {
  date: string
  status: string
}

export interface PayrollResult {
  base_salary: number
  working_days: number
  unpaid_leave_days: number
  leave_deduction: number
  ot_hours: number
  ot_amount: number
  allowances_total: number
  gross_pay: number
}

/** Mon–Sat working days in a month, excluding public holidays */
export function countWorkingDays(year: number, month: number, publicHolidays: string[]): number {
  const phSet = new Set(publicHolidays)
  const days = getDaysInMonth(new Date(year, month - 1))
  let count = 0
  for (let d = 1; d <= days; d++) {
    const date = new Date(year, month - 1, d)
    const dow = getDay(date) // 0=Sun
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    if (dow !== 0 && !phSet.has(iso)) count++ // Mon–Sat, not PH
  }
  return count
}

export function calculatePayroll(
  monthlySalary: number,
  year: number,
  month: number,
  attendance: AttendanceRow[],
  allowances: AllowanceRow[],
  leaves: LeaveRow[],
  publicHolidays: string[]
): PayrollResult {
  const workingDays = countWorkingDays(year, month, publicHolidays)
  const dailyRate = monthlySalary / workingDays
  const hourlyRate = monthlySalary / (workingDays * 8)

  const phSet = new Set(publicHolidays)

  const unpaidLeaveDays = leaves.filter(l => l.status === 'approved').length
  const leaveDeduction = unpaidLeaveDays * dailyRate

  let otHours = 0
  let otAmount = 0

  for (const a of attendance) {
    if (!a.clock_out_at || a.hours_worked == null) continue
    if (phSet.has(a.date)) {
      // PH: 2× for all hours
      otAmount += a.hours_worked * hourlyRate * 2
    } else {
      // Normal: 1.5× for hours beyond 8
      const ot = Math.max(0, a.hours_worked - 8)
      otHours += ot
      otAmount += ot * hourlyRate * 1.5
    }
  }

  const allowancesTotal = allowances
    .filter(a => a.status === 'approved')
    .reduce((sum, a) => sum + a.amount, 0)

  const grossPay = monthlySalary - leaveDeduction + otAmount + allowancesTotal

  return {
    base_salary: monthlySalary,
    working_days: workingDays,
    unpaid_leave_days: unpaidLeaveDays,
    leave_deduction: leaveDeduction,
    ot_hours: otHours,
    ot_amount: otAmount,
    allowances_total: allowancesTotal,
    gross_pay: grossPay,
  }
}

export function formatMYR(amount: number): string {
  return `RM ${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
}
