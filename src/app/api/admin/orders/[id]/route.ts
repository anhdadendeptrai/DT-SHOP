import { NextResponse } from 'next/server'
import { requireAdmin, logAdminAudit } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import {
  generateSecureLicenseKey,
  hashLicenseKey,
  getKeyPrefix,
} from '@/lib/license'
import { encryptText, decryptText } from '@/lib/encryption'
import { sendOrderDeliveredEmail } from '@/lib/email'

interface RouteParams {
  params: Promise<{ id: string }>
}

const VALID_STATUSES = ['pending_contact', 'processing', 'delivered', 'completed', 'cancelled'] as const

export async function GET(request: Request, { params }: RouteParams) {
  try {
    await requireAdmin()
    const { id: orderId } = await params
    const supabase = await createAdminClient()

    const { data: order, error } = await (supabase.from('orders') as any)
      .select('*, products(*), plans(*), profiles(id, email, full_name, created_at)')
      .eq('id', orderId)
      .single()

    if (error || !order) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 })
    }

    const [licenseRes, logsRes] = await Promise.all([
      order.assigned_license_id
        ? (supabase.from('licenses') as any)
            .select('*, activations(*)')
            .eq('id', order.assigned_license_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      (supabase.from('audit_logs') as any)
        .select('*, profiles(email, full_name)')
        .eq('entity_type', 'order')
        .eq('entity_id', orderId)
        .order('created_at', { ascending: false }),
    ])

    let assignedLicense = null
    if (licenseRes?.data) {
      assignedLicense = {
        ...licenseRes.data,
        full_key: licenseRes.data.key_encrypted
          ? decryptText(licenseRes.data.key_encrypted)
          : null,
      }
    }

    return NextResponse.json({
      order,
      assignedLicense,
      logs: logsRes?.data || [],
    })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const admin = await requireAdmin()
    const { id: orderId } = await params
    const body = await request.json().catch(() => ({}))
    const { action } = body

    const supabase = await createAdminClient()

    const { data: order, error: orderErr } = await (supabase.from('orders') as any)
      .select('*, products(*), plans(*), profiles(email, full_name)')
      .eq('id', orderId)
      .single()

    if (orderErr || !order) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 })
    }

    // 1. Tạo key theo gói/thời hạn và giao cho khách (chuyển trạng thái -> Đã giao)
    if (action === 'generate_key_and_deliver') {
      const durationDays =
        body.duration_days !== undefined
          ? Math.max(0, Number(body.duration_days))
          : Number(order.plans?.duration_days ?? 30)

      const maxDevices =
        body.max_devices !== undefined
          ? Math.max(1, Number(body.max_devices))
          : Number(order.plans?.max_devices ?? 1)

      const rawKey = generateSecureLicenseKey()
      const keyHash = hashLicenseKey(rawKey)
      const keyPrefix = getKeyPrefix(rawKey)
      const keyEncrypted = encryptText(rawKey)

      const { data: newLic, error: licError } = await (supabase.from('licenses') as any)
        .insert({
          key_hash: keyHash,
          key_prefix: keyPrefix,
          key_encrypted: keyEncrypted,
          plan_id: order.plan_id,
          product_id: order.product_id,
          user_id: order.user_id,
          order_id: order.id,
          duration_days: durationDays,
          activated_at: null,
          expires_at: null, // Hạn tính từ lúc khách nhập key lần đầu vào tool
          status: 'active',
          max_devices: maxDevices,
          notes: `Đơn ${order.payment_code} (${order.profiles?.email || ''})`,
        })
        .select()
        .single()

      if (licError || !newLic) {
        console.error('Lỗi tạo license khi giao đơn:', licError)
        return NextResponse.json({ error: 'Không thể tạo license key' }, { status: 500 })
      }

      const nowIso = new Date().toISOString()
      const deliveredContent = `License Key: ${rawKey}\nThời hạn: ${durationDays === 0 ? 'Vĩnh viễn' : `${durationDays} ngày (tính từ lúc nhập vào tool)`}\nSố máy tối đa: ${maxDevices}`

      await (supabase.from('orders') as any)
        .update({
          status: 'delivered',
          assigned_license_id: newLic.id,
          delivered_content: deliveredContent,
          delivered_at: nowIso,
          admin_note: body.admin_note !== undefined ? body.admin_note : order.admin_note,
        })
        .eq('id', orderId)

      await logAdminAudit({
        adminId: admin.user.id,
        action: 'admin_generate_key_and_deliver',
        entityType: 'order',
        entityId: orderId,
        metadata: {
          from_status: order.status,
          to_status: 'delivered',
          license_id: newLic.id,
          key_prefix: keyPrefix,
          duration_days: durationDays,
          max_devices: maxDevices,
        },
      })

      if (order.profiles?.email) {
        sendOrderDeliveredEmail({
          to: order.profiles.email,
          orderCode: order.payment_code,
          productName: order.products?.name || 'Tool MMO',
          deliveredContent,
        }).catch(() => {})
      }

      return NextResponse.json({
        success: true,
        message: 'Đã tạo License Key, gắn vào tài khoản khách và chuyển đơn sang Đã giao!',
        full_key: rawKey,
        license: { ...newLic, full_key: rawKey },
      })
    }

    // 2. Bàn giao thủ công (tài khoản, source code, dịch vụ) -> Đánh dấu Đã giao
    if (action === 'mark_manual_delivered') {
      const deliveredContent = String(body.delivered_content || '').trim()
      if (!deliveredContent) {
        return NextResponse.json(
          { error: 'Vui lòng nhập nội dung đã bàn giao trước khi đánh dấu đã giao' },
          { status: 400 }
        )
      }

      const nowIso = new Date().toISOString()
      await (supabase.from('orders') as any)
        .update({
          status: 'delivered',
          delivered_content: deliveredContent,
          delivered_at: nowIso,
          admin_note: body.admin_note !== undefined ? body.admin_note : order.admin_note,
        })
        .eq('id', orderId)

      await logAdminAudit({
        adminId: admin.user.id,
        action: 'admin_manual_deliver_order',
        entityType: 'order',
        entityId: orderId,
        metadata: {
          from_status: order.status,
          to_status: 'delivered',
        },
      })

      if (order.profiles?.email) {
        sendOrderDeliveredEmail({
          to: order.profiles.email,
          orderCode: order.payment_code,
          productName: order.products?.name || 'Sản phẩm số',
          deliveredContent,
        }).catch(() => {})
      }

      return NextResponse.json({
        success: true,
        message: 'Đã lưu nội dung bàn giao và chuyển đơn sang Đã giao!',
      })
    }

    // 3. Đổi trạng thái / Cập nhật ghi chú nội bộ
    const newStatus = body.status
    const adminNote = body.admin_note

    const updates: Record<string, any> = {}
    if (adminNote !== undefined) {
      updates.admin_note = adminNote
    }

    if (newStatus && newStatus !== order.status) {
      if (!VALID_STATUSES.includes(newStatus)) {
        return NextResponse.json({ error: 'Trạng thái đơn hàng không hợp lệ' }, { status: 400 })
      }
      updates.status = newStatus
      const nowIso = new Date().toISOString()
      if (newStatus === 'delivered' && !order.delivered_at) updates.delivered_at = nowIso
      if (newStatus === 'completed') updates.completed_at = nowIso
      if (newStatus === 'cancelled') updates.cancelled_at = nowIso
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: true, message: 'Không có thay đổi' })
    }

    await (supabase.from('orders') as any).update(updates).eq('id', orderId)

    await logAdminAudit({
      adminId: admin.user.id,
      action: updates.status ? 'admin_update_order_status' : 'admin_update_order_note',
      entityType: 'order',
      entityId: orderId,
      metadata: {
        from_status: order.status,
        to_status: updates.status || order.status,
        note_updated: adminNote !== undefined,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Đã cập nhật đơn hàng thành công!',
    })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}
