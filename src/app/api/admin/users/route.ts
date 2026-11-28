import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const search = (searchParams.get('search') || '').trim().toLowerCase()

    const supabase = await createAdminClient()
    const { data: profiles, error } = await (supabase.from('profiles') as any)
      .select('id, email, full_name, role, created_at, licenses(id), orders(id)')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: `Không thể tải danh sách người dùng: ${error.message}` }, { status: 500 })
    }

    const filtered = (profiles || []).filter((u: any) => {
      if (!search) return true
      return (
        u.email?.toLowerCase().includes(search) ||
        u.full_name?.toLowerCase().includes(search)
      )
    })

    return NextResponse.json({ users: filtered })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}
