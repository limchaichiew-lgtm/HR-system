'use client'

import { useState } from 'react'
import { Download, CheckCircle } from 'lucide-react'
import type { PayrollResult } from '@/lib/payroll'

type DriverRow = { driver: { id: string; name: string; monthly_salary: number }; result: PayrollResult }

interface Props {
  rows: DriverRow[]
  month: number
  year: number
  isFinalized: boolean
  monthLabel: string
}

export default function PayrollActions({ rows, month, year, isFinalized, monthLabel }: Props) {
  const [loading, setLoading] = useState<string | null>(null)

  async function exportExcel() {
    setLoading('excel')
    const res = await fetch('/api/payroll/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows, month, year, monthLabel, format: 'excel' }),
    })
    const blob = await res.blob()
    download(blob, `payroll-${year}-${String(month).padStart(2, '0')}.xlsx`)
    setLoading(null)
  }

  async function exportPDF() {
    setLoading('pdf')
    const res = await fetch('/api/payroll/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows, month, year, monthLabel, format: 'pdf' }),
    })
    const blob = await res.blob()
    download(blob, `payroll-${year}-${String(month).padStart(2, '0')}.pdf`)
    setLoading(null)
  }

  function download(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex gap-2 flex-wrap">
      <button
        onClick={exportExcel}
        disabled={!!loading || rows.length === 0}
        className="flex items-center gap-1.5 bg-green-600 text-white text-sm font-medium px-3 py-2 rounded-lg disabled:opacity-50"
      >
        <Download size={14} />
        {loading === 'excel' ? 'Generating...' : 'Excel'}
      </button>
      <button
        onClick={exportPDF}
        disabled={!!loading || rows.length === 0}
        className="flex items-center gap-1.5 bg-red-600 text-white text-sm font-medium px-3 py-2 rounded-lg disabled:opacity-50"
      >
        <Download size={14} />
        {loading === 'pdf' ? 'Generating...' : 'PDF'}
      </button>
      {isFinalized && (
        <span className="flex items-center gap-1 text-green-700 text-sm font-medium px-2">
          <CheckCircle size={14} /> Finalized
        </span>
      )}
    </div>
  )
}
