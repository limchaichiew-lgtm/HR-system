import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { formatMYR } from '@/lib/payroll'

const TYPE_LABELS: Record<string, string> = {
  meal: 'Meal', overnight: 'Overnight', transport: 'Transport', handphone: 'Handphone', custom: 'Other'
}

export default async function AllowancesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: driver } = await supabase.from('drivers').select('id').eq('phone_number', user.phone ?? '').single()
  const { data: allowances } = await supabase
    .from('allowances')
    .select('*')
    .eq('driver_id', driver?.id ?? '')
    .order('date', { ascending: false })
    .limit(50)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 px-4 py-4 flex items-center justify-between">
        <h1 className="font-semibold text-gray-900">My Allowance Claims</h1>
        <Link href="/allowances/new" className="flex items-center gap-1 bg-blue-600 text-white text-sm font-medium px-3 py-1.5 rounded-lg">
          <Plus size={14} /> New
        </Link>
      </div>

      <div className="px-4 py-4 space-y-2">
        {!allowances?.length ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">📋</p>
            <p>No claims yet</p>
            <Link href="/allowances/new" className="mt-3 inline-block text-blue-600 font-medium text-sm underline">Submit your first claim</Link>
          </div>
        ) : allowances.map(a => (
          <div key={a.id} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-gray-900">{formatMYR(a.amount)}</p>
                <p className="text-sm text-gray-600 mt-0.5">{TYPE_LABELS[a.type] ?? a.type}</p>
                {a.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{a.description}</p>}
                <p className="text-xs text-gray-400 mt-1">{format(new Date(a.date), 'd MMM yyyy')}</p>
              </div>
              <Badge variant={a.status as 'approved' | 'rejected'}>
                {a.status === 'approved' ? 'Approved' : 'Rejected'}
              </Badge>
            </div>
            {a.status === 'rejected' && a.rejection_reason && (
              <p className="mt-2 text-xs text-red-600 bg-red-50 rounded-lg px-2 py-1">
                Reason: {a.rejection_reason}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
