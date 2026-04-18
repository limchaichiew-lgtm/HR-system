'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'

export default function DeleteHolidayButton({ holidayId }: { holidayId: string }) {
  const router = useRouter()

  async function del() {
    if (!confirm('Delete this holiday?')) return
    const supabase = createClient()
    await supabase.from('public_holidays').delete().eq('id', holidayId)
    router.refresh()
  }

  return (
    <button onClick={del} className="text-gray-400 hover:text-red-500 p-1">
      <Trash2 size={14} />
    </button>
  )
}
