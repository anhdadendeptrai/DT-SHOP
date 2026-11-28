import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

function handleAdminError(err: any) {
  if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 })
  }
  return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
}

export async function GET() {
  try {
    await requireAdmin()
    const supabase = await createAdminClient()
    const { data: quotes, error } = await (supabase.from('quotes') as any)
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: `Không thể tải báo giá: ${error.message}` }, { status: 500 })
    }
    return NextResponse.json({ quotes: quotes || [] })
  } catch (err: any) {
    return handleAdminError(err)
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin()
    const { quote_id, status, admin_notes } = await request.json()

    if (!quote_id) {
      return NextResponse.json({ error: 'Thiếu quote_id' }, { status: 400 })
    }

    const supabase = await createAdminClient()
    const updateData: any = {}
    if (status) updateData.status = status
    if (admin_notes !== undefined) updateData.admin_notes = admin_notes

    const { error } = await (supabase.from('quotes') as any).update(updateData).eq('id', quote_id)
    if (error) {
      return NextResponse.json({ error: `Không thể cập nhật: ${error.message}` }, { status: 400 })
    }

    try {
      await (supabase.from('audit_logs') as any).insert({
        user_id: admin.user.id,
        action: 'admin_update_quote',
        entity_type: 'quote',
        entity_id: quote_id,
        metadata: updateData,
      })
    } catch {}

    return NextResponse.json({ success: true, message: 'Đã cập nhật yêu cầu báo giá' })
  } catch (err: any) {
    return handleAdminError(err)
  }
}
