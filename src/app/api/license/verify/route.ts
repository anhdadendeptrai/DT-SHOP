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

const verifySchema = z.object({
  key: z.string().min(16),
  hwid: z.string().optional(),
  product_id: z.string().trim().min(1).optional(),
  product_slug: z.string().trim().min(1).optional(),
})

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1'
    const rateLimit = checkRateLimit(`verify:${ip}`, 30, 60000)

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          valid: false,
          status: 'rate_limited',
          message: 'Quá nhiều yêu cầu kiểm tra. Vui lòng thử lại sau ít phút.',
        },
        { status: 429 }
      )
    }

    const body = await request.json()
    const validation = verifySchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { valid: false, status: 'invalid', message: 'Mã Key không đúng định dạng.' },
        { status: 400 }
      )
    }

    const { key, hwid, product_id, product_slug } = validation.data
    const keyHash = hashLicenseKey(key)

    const supabase = await createAdminClient()

    const { data: license, error: licError } = await (supabase.from('licenses') as any)
      .select('*, products(*), plans(*)')
      .eq('key_hash', keyHash)
      .single()

    if (licError || !license) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          status: 'invalid',
          message: 'License Key không tồn tại trên hệ thống.',
        },
        { status: 404 }
      )
    }

    // Kiểm tra key có thuộc đúng phần mềm (product_id / product_slug) hay không
    if (!matchesProductScope(license, { product_id, product_slug })) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          status: 'product_mismatch',
          error: 'PRODUCT_MISMATCH',
          message: 'License Key này không dành cho phần mềm hiện tại.',
        },
        { status: 403 }
      )
    }

    // Kiểm tra trạng thái khóa
    if (license.status === 'locked') {
      return NextResponse.json({
        success: false,
        valid: false,
        status: 'locked',
        message: 'License Key đã bị khóa.',
        product_name: license.products?.name,
      })
    }

    // Kiểm tra hạn sử dụng
    if (license.expires_at) {
      const expTime = new Date(license.expires_at).getTime()
      if (expTime < Date.now()) {
        if (license.status !== 'expired') {
          await (supabase.from('licenses') as any)
            .update({ status: 'expired' })
            .eq('id', license.id)
        }

        return NextResponse.json({
          success: false,
          valid: false,
          status: 'expired',
          message: 'License Key đã hết hạn sử dụng.',
          product_name: license.products?.name,
          expires_at: license.expires_at,
        })
      }
    }

    // Nếu tool gửi kèm HWID -> Kiểm tra máy có trong danh sách kích hoạt không
    if (hwid) {
      const { data: activation } = await (supabase.from('activations') as any)
        .select('*')
        .eq('license_id', license.id)
        .eq('hwid', hwid)
        .single()

      if (!activation) {
        return NextResponse.json(
          {
            success: false,
            valid: false,
            status: 'unbound_device',
            message: 'Thiết bị này chưa được kích hoạt cho key. Vui lòng gọi API activate.',
          },
          { status: 403 }
        )
      }

      // Cập nhật last_seen
      await (supabase.from('activations') as any)
        .update({ last_seen: new Date().toISOString() })
        .eq('id', activation.id)
    }

    // Cấp mới signed token offline (giới hạn exp không vượt quá expires_at của license)
    const jwtSecret = process.env.LICENSE_JWT_SECRET || 'dt-shop-default-license-secret-32-chars'
    const ttlSeconds = computeTokenTtlSeconds(license.expires_at, 86400)
    const token = signLicenseJwt(
      {
        license_id: license.id,
        product_id: license.product_id,
        hwid: hwid || 'CHECKER',
        expires_at: license.expires_at,
      },
      jwtSecret,
      ttlSeconds
    )

    return NextResponse.json({
      success: true,
      valid: true,
      status: 'active',
      message: 'License Key hợp lệ và đang hoạt động.',
      product_id: license.product_id,
      product_slug: license.products?.slug,
      product_name: license.products?.name,
      plan_name: license.plans?.name,
      expires_at: license.expires_at,
      max_devices: license.max_devices,
      token,
    })
  } catch (err) {
    console.error('Lỗi API verify license:', err)
    return NextResponse.json(
      { valid: false, status: 'error', message: 'Lỗi kiểm tra bản quyền' },
      { status: 500 }
    )
  }
}
