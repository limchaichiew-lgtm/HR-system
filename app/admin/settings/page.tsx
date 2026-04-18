import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format } from 'date-fns'
import AddHolidayButton from './AddHolidayButton'
import DeleteHolidayButton from './DeleteHolidayButton'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { data: holidays } = await supabase
    .from('public_holidays')
    .select('*')
    .order('date')

  return (
    <div className="p-4 md:p-6 pb-20 md:pb-6">
      <h1 className="text-xl font-bold text-gray-900 mb-6">Settings</h1>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Public Holidays</h2>
          <AddHolidayButton />
        </div>
        <div className="divide-y divide-gray-50">
          {(holidays ?? []).map(h => (
            <div key={h.id} className="px-4 py-2.5 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-800">{h.name}</p>
                <p className="text-xs text-gray-500">{format(new Date(h.date), 'EEEE, d MMMM yyyy')}</p>
              </div>
              <DeleteHolidayButton holidayId={h.id} />
            </div>
          ))}
          {!holidays?.length && <p className="px-4 py-3 text-sm text-gray-400">No public holidays configured</p>}
        </div>
      </div>
    </div>
  )
}
