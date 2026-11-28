import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import {
  hashLicenseKey,
  signLicenseJwt,
  computeTokenTtlSeconds,
  matchesProductScope,
} from '@/lib/license'
import { checkRateLimit } from '@/lib/rate-limit'

const activateSchema = z.object({
  key: z.string().min(16),
  hwid: z.string().min(4),
  device_name: z.string().default('PC-User'),
  product_id: z.string().trim().min(1).optional(),
  product_slug: z.string().trim().min(1).optional(),
})

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1'
    const rateLimit = checkRateLimit(`activate:${ip}`, 15, 60000)

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'RATE_LIMIT_EXCEEDED',
          message: 'Bạn đã thực hiện quá nhiều yêu cầu. Vui lòng thử lại sau 1 phút.',
        },
        { status: 429 }
      )
    }

    const body = await request.json()
    const validation = activateSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'INVALID_INPUT',
          message: 'Định dạng Key hoặc HWID máy tính không hợp lệ.',
        },
        { status: 400 }
      )
    }

    const { key, hwid, device_name, product_id, product_slug } = validation.data
    const keyHash = hashLicenseKey(key)
    const supabase = await createAdminClient()

    const { data: license, error: licError } = await (supabase.from('licenses') as any)
      .select('*, products(*), plans(*)')
      .eq('key_hash', keyHash)
      .single()

    if (licError || !license) {
      try {
        await (supabase.from('audit_logs') as any).insert({
          action: 'activate_failed_key_not_found',
          entity_type: 'license',
          ip_address: ip,
          metadata: { hwid, key_prefix: key.slice(0, 8) },
        })
      } catch {}

      return NextResponse.json(
        {
          success: false,
          error: 'KEY_NOT_FOUND',
          message: 'Mã License Key không tồn tại hoặc không chính xác.',
        },
        { status: 404 }
      )
    }

    // 0. Kiểm tra key có thuộc đúng phần mềm (product_id / product_slug) hay không
    if (!matchesProductScope(license, { product_id, product_slug })) {
      try {
        await (supabase.from('audit_logs') as any).insert({
          user_id: license.user_id,
          action: 'activate_failed_product_mismatch',
          entity_type: 'license',
          entity_id: license.id,
          ip_address: ip,
          metadata: {
            hwid,
            expected_product_id: product_id || null,
            expected_product_slug: product_slug || null,
            actual_product_id: license.product_id,
            actual_product_slug: license.products?.slug || null,
          },
        })
      } catch {}

      return NextResponse.json(
        {
          success: false,
          error: 'PRODUCT_MISMATCH',
          message: 'License Key này không dành cho phần mềm hiện tại.',
        },
        { status: 403 }
      )
    }

    // 1. Kiểm tra trạng thái khóa
    if (license.status === 'locked') {
      return NextResponse.json(
        {
          success: false,
          error: 'KEY_LOCKED',
          message: 'License Key này đã bị tạm khóa do vi phạm chính sách hoặc yêu cầu từ Admin.',
        },
        { status: 403 }
      )
    }

    // 2. Nếu là LẦN ĐẦU nhập key vào tool (activated_at chưa có) -> bắt đầu tính hạn từ lúc này!
    let effectiveExpiresAt: string | null = license.expires_at
    let effectiveActivatedAt: string | null = license.activated_at

    if (!effectiveActivatedAt) {
      const nowDate = new Date()
      effectiveActivatedAt = nowDate.toISOString()
      const durationDays = Number(license.duration_days ?? license.plans?.duration_days ?? 0)

      if (durationDays > 0 && !effectiveExpiresAt) {
        const expDate = new Date(nowDate.getTime() + durationDays * 24 * 60 * 60 * 1000)
        effectiveExpiresAt = expDate.toISOString()
      }

      await (supabase.from('licenses') as any)
        .update({
          activated_at: effectiveActivatedAt,
          expires_at: effectiveExpiresAt,
        })
        .eq('id', license.id)
    }

    // 3. Kiểm tra hết hạn
    if (effectiveExpiresAt) {
      const expTime = new Date(effectiveExpiresAt).getTime()
      if (expTime < Date.now()) {
        if (license.status !== 'expired') {
          await (supabase.from('licenses') as any)
            .update({ status: 'expired' })
            .eq('id', license.id)
        }

        return NextResponse.json(
          {
            success: false,
            error: 'KEY_EXPIRED',
            message: `License Key đã hết hạn sử dụng vào ngày ${new Date(effectiveExpiresAt).toLocaleDateString('vi-VN')}. Vui lòng gia hạn.`,
            expires_at: effectiveExpiresAt,
          },
          { status: 400 }
        )
      }
    }

    // 4. Kiểm tra danh sách thiết bị đã kích hoạt (Activations)
    const { data: activations } = await (supabase.from('activations') as any)
      .select('*')
      .eq('license_id', license.id)

    const existingActivation = (activations || []).find((a: any) => a.hwid === hwid)

    if (existingActivation) {
      await (supabase.from('activations') as any)
        .update({
          last_seen: new Date().toISOString(),
          device_name,
          ip_address: ip,
        })
        .eq('id', existingActivation.id)
    } else {
      const currentCount = (activations || []).length
      if (currentCount >= license.max_devices) {
        return NextResponse.json(
          {
            success: false,
            error: 'MAX_DEVICES_REACHED',
            message: `Key này chỉ cho phép kích hoạt tối đa ${license.max_devices} máy. Vui lòng liên hệ Admin hoặc gỡ bớt máy cũ trong tài khoản.`,
            max_devices: license.max_devices,
            active_devices: currentCount,
          },
          { status: 403 }
        )
      }

      await (supabase.from('activations') as any).insert({
        license_id: license.id,
        hwid,
        device_name,
        ip_address: ip,
        last_seen: new Date().toISOString(),
      })
    }

    const jwtSecret = process.env.LICENSE_JWT_SECRET || 'dt-shop-default-license-secret-32-chars'
    const ttlSeconds = computeTokenTtlSeconds(effectiveExpiresAt, 86400)
    const token = signLicenseJwt(
      {
        license_id: license.id,
        product_id: license.product_id,
        hwid,
        expires_at: effectiveExpiresAt,
      },
      jwtSecret,
      ttlSeconds
    )

    try {
      await (supabase.from('audit_logs') as any).insert({
        user_id: license.user_id,
        action: 'activate_success',
        entity_type: 'license',
        entity_id: license.id,
        ip_address: ip,
        metadata: {
          hwid,
          device_name,
          is_new_device: !existingActivation,
          first_activation: !license.activated_at,
          expires_at: effectiveExpiresAt,
        },
      })
    } catch {}

    return NextResponse.json({
      success: true,
      status: 'active',
      message: 'Kích hoạt bản quyền thành công!',
      token,
      product: {
        id: license.products?.id,
        slug: license.products?.slug,
        name: license.products?.name,
        version: license.products?.version,
      },
      plan: {
        name: license.plans?.name,
      },
      license: {
        id: license.id,
        key_prefix: license.key_prefix,
        activated_at: effectiveActivatedAt,
        expires_at: effectiveExpiresAt,
        is_lifetime: !effectiveExpiresAt,
        max_devices: license.max_devices,
      },
    })
  } catch (err) {
    console.error('Lỗi API activate license:', err)
    return NextResponse.json(
      {
        success: false,
        error: 'SERVER_ERROR',
        message: 'Lỗi máy chủ khi kích hoạt key. Vui lòng thử lại.',
      },
      { status: 500 }
    )
  }
}
