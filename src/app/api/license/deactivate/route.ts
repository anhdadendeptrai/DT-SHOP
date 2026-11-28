import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { hashLicenseKey } from '@/lib/license'

const deactivateSchema = z.object({
  key: z.string().min(16),
  hwid: z.string().min(4),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validation = deactivateSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: 'Dữ liệu không hợp lệ.' },
        { status: 400 }
      )
    }

    const { key, hwid } = validation.data
    const keyHash = hashLicenseKey(key)

    const supabase = await createAdminClient()

    const { data: license } = await (supabase.from('licenses') as any)
      .select('id, user_id')
      .eq('key_hash', keyHash)
      .single()

    if (!license) {
      return NextResponse.json(
        { success: false, message: 'License Key không tồn tại.' },
        { status: 404 }
      )
    }

    // Xóa activation tương ứng với hwid
    const { error: delError } = await (supabase.from('activations') as any)
      .delete()
      .eq('license_id', license.id)
      .eq('hwid', hwid)

    if (delError) {
      return NextResponse.json(
        { success: false, message: 'Lỗi khi gỡ máy tính.' },
        { status: 500 }
      )
    }

    // Ghi audit log
    try {
      await (supabase.from('audit_logs') as any).insert({
        user_id: license.user_id,
        action: 'device_deactivated',
        entity_type: 'activation',
        metadata: { license_id: license.id, hwid },
      })
    } catch {}

    return NextResponse.json({
      success: true,
      message: 'Gỡ liên kết máy tính thành công. Bây giờ bạn có thể kích hoạt trên máy mới.',
    })
  } catch (err) {
    console.error('Lỗi deactivation API:', err)
    return NextResponse.json(
      { success: false, message: 'Lỗi máy chủ' },
      { status: 500 }
    )
  }
}
