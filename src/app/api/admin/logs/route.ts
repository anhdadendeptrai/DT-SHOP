import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    await requireAdmin()
    const supabase = await createAdminClient()
    const { data: logs, error } = await (supabase.from('audit_logs') as any)
      .select('*, profiles(email, full_name)')
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) {
      return NextResponse.json({ error: `Không thể tải nhật ký: ${error.message}` }, { status: 500 })
    }
    return NextResponse.json({ logs: logs || [] })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}
