import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const search = (searchParams.get('search') || '').trim().toLowerCase()
    const status = searchParams.get('status') || 'all'
    const countOnly = searchParams.get('countOnly') === '1'

    const supabase = await createAdminClient()

    if (countOnly) {
      const { count } = await (supabase.from('orders') as any)
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending_contact')
      return NextResponse.json({ pendingCount: count || 0 })
    }

    let query = (supabase.from('orders') as any)
      .select(
        'id, payment_code, amount, status, created_at, products(id, name, slug, category), plans(id, name, duration_days, max_devices), profiles(id, email, full_name)'
      )
      .order('created_at', { ascending: false })

    if (status !== 'all') {
      query = query.eq('status', status)
    }

    const { data: orders, error } = await query

    if (error) {
      return NextResponse.json({ orders: [], pendingCount: 0 })
    }

    const pendingCount = (orders || []).filter((o: any) => o.status === 'pending_contact').length

    const filtered = (orders || []).filter((o: any) => {
      if (!search) return true
      return (
        o.payment_code?.toLowerCase().includes(search) ||
        o.profiles?.email?.toLowerCase().includes(search) ||
        o.profiles?.full_name?.toLowerCase().includes(search) ||
        o.products?.name?.toLowerCase().includes(search)
      )
    })

    // Đơn "Chờ liên hệ" mới nhất lên đầu, tiếp theo là các đơn khác mới nhất lên đầu
    filtered.sort((a: any, b: any) => {
      const aPending = a.status === 'pending_contact' ? 0 : 1
      const bPending = b.status === 'pending_contact' ? 0 : 1
      if (aPending !== bPending) return aPending - bPending
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })

    return NextResponse.json({ orders: filtered, pendingCount })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}
