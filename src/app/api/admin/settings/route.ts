import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { requireAdmin, logAdminAudit } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { getSiteSettingsFresh } from '@/lib/settings'
import { sendTelegramAlert } from '@/lib/telegram'

const settingsSchema = z.object({
  zalo_phone: z.string().min(8).max(30),
  zalo_url: z.string().url(),
  zalo_qr_url: z.string().max(1_500_000).optional().nullable(),
  message_template: z.string().min(10).max(1000),
  auto_cancel_hours: z.number().int().min(1).max(720),
  telegram_enabled: z.boolean(),
})

export async function GET() {
  try {
    await requireAdmin()
    const settings = await getSiteSettingsFresh()
    return NextResponse.json({ settings })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin()
    const body = await request.json().catch(() => ({}))
    const validation = settingsSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Dữ liệu cấu hình không hợp lệ', details: validation.error.flatten() },
        { status: 400 }
      )
    }

    const supabase = await createAdminClient()
    const data = validation.data

    const { error } = await (supabase.from('site_settings') as any).upsert({
      id: 1,
      zalo_phone: data.zalo_phone.trim(),
      zalo_url: data.zalo_url.trim(),
      zalo_qr_url: data.zalo_qr_url || null,
      message_template: data.message_template.trim(),
      auto_cancel_hours: data.auto_cancel_hours,
      telegram_enabled: data.telegram_enabled,
    })

    if (error) {
      console.error('Lỗi lưu site_settings:', error)
      return NextResponse.json({ error: 'Không thể lưu cấu hình' }, { status: 500 })
    }

    revalidateTag('site-settings', 'max')
    revalidatePath('/', 'layout')

    await logAdminAudit({
      adminId: admin.user.id,
      action: 'admin_update_site_settings',
      entityType: 'settings',
      entityId: '1',
      metadata: {
        zalo_phone: data.zalo_phone,
        auto_cancel_hours: data.auto_cancel_hours,
        telegram_enabled: data.telegram_enabled,
      },
    })

    return NextResponse.json({ success: true, message: 'Đã lưu cài đặt thành công!' })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin()
    const body = await request.json().catch(() => ({}))

    if (body.action === 'test_telegram') {
      const ok = await sendTelegramAlert(
        '✅ <b>[DT SHOP] Kiểm tra kết nối Telegram thành công!</b>\nHệ thống thông báo đơn hàng mới đã sẵn sàng hoạt động.'
      )
      if (!ok) {
        return NextResponse.json(
          { error: 'Gửi thử thất bại. Kiểm tra lại TELEGRAM_BOT_TOKEN và TELEGRAM_CHAT_ID.' },
          { status: 400 }
        )
      }
      return NextResponse.json({ success: true, message: 'Đã gửi tin nhắn thử tới Telegram!' })
    }

    return NextResponse.json({ error: 'Action không hợp lệ' }, { status: 400 })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}
