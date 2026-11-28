import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient, createAdminClient } from '@/lib/supabase/server'

const schema = z.object({
  activation_id: z.string().min(1),
  license_id: z.string().min(1),
})

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
    }

    const body = await request.json()
    const validation = schema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 })
    }

    const { activation_id, license_id } = validation.data
    const adminSupabase = await createAdminClient()

    // Kiểm tra quyền sở hữu license
    const { data: license } = await (adminSupabase.from('licenses') as any)
      .select('id, user_id')
      .eq('id', license_id)
      .single()

    if (!license || license.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Bạn không có quyền thực hiện thao tác này' },
        { status: 403 }
      )
    }

    // Xóa activation
    const { error: delError } = await (adminSupabase.from('activations') as any)
      .delete()
      .eq('id', activation_id)
      .eq('license_id', license_id)

    if (delError) {
      return NextResponse.json({ error: 'Không thể gỡ thiết bị' }, { status: 500 })
    }

    // Audit log
    try {
      await (adminSupabase.from('audit_logs') as any).insert({
        user_id: user.id,
        action: 'user_unbind_device',
        entity_type: 'activation',
        entity_id: activation_id,
        metadata: { license_id },
      })
    } catch {}

    return NextResponse.json({
      success: true,
      message: 'Đã gỡ thiết bị thành công! Bây giờ bạn có thể kích hoạt máy khác.',
    })
  } catch (err) {
    console.error('Lỗi khi gỡ thiết bị:', err)
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 })
  }
}
