'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LeaveActions({ leaveId }: { leaveId: string }) {
  const router = useRouter()

  async function update(status: 'approved' | 'rejected') {
    const supabase = createClient()
    await supabase.from('leave_requests').update({ status }).eq('id', leaveId)
    router.refresh()
  }

  return (
    <div className="flex gap-1">
      <button onClick={() => update('approved')} className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded-lg">Approve</button>
      <button onClick={() => update('rejected')} className="text-xs bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-lg">Reject</button>
    </div>
  )
}
