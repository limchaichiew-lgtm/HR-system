import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  // Verify caller is an admin
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: admin } = await supabase.from('admins').select('id').eq('id', user.id).single()
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { name, phone_number, email, monthly_salary } = await request.json()

  // Use service role client to create auth user and send password reset email
  const service = await createServiceClient()

  const { data: authUser, error: authErr } = await service.auth.admin.createUser({
    email,
    email_confirm: true,
  })
  if (authErr) return NextResponse.json({ error: authErr.message }, { status: 400 })

  // Insert driver record
  const { error: dbErr } = await service.from('drivers').insert({
    name,
    phone_number,
    email,
    monthly_salary,
    is_active: true,
  })
  if (dbErr) {
    // Roll back auth user if DB insert fails
    await service.auth.admin.deleteUser(authUser.user.id)
    return NextResponse.json({ error: dbErr.message }, { status: 400 })
  }

  // Send password setup email
  await service.auth.admin.generateLink({
    type: 'recovery',
    email,
  })

  return NextResponse.json({ success: true })
}
