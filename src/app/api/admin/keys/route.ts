import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin, logAdminAudit } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import {
  generateSecureLicenseKey,
  hashLicenseKey,
  getKeyPrefix,
} from '@/lib/license'
import { encryptText, decryptText } from '@/lib/encryption'

function computeDisplayStatus(lic: any): 'unused' | 'active' | 'expired' | 'locked' {
  if (lic.status === 'locked') return 'locked'
  if (
    lic.status === 'expired' ||
    (lic.expires_at && new Date(lic.expires_at).getTime() < Date.now())
  ) {
    return 'expired'
  }
  if (!lic.activated_at) return 'unused'
  return 'active'
}

// GET: Danh sách License Keys (chỉ Admin mới được giải mã full_key để xem lại)
export async function GET(request: Request) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const search = (searchParams.get('search') || '').trim()
    const statusFilter = searchParams.get('status') || 'all'

    const supabase = await createAdminClient()
    const { data: licenses, error } = await (supabase.from('licenses') as any)
      .select('*, products(id, name, slug), plans(id, name, duration_days), profiles(email, full_name), activations(*)')
      .order('created_at', { ascending: false })

    if (error) {
      console.warn('Lỗi lấy danh sách keys:', error)
      return NextResponse.json({ licenses: [] })
    }

    const searchLower = search.toLowerCase()
    const searchHash = search.length >= 12 ? hashLicenseKey(search) : null

    const mapped = (licenses || []).map((lic: any) => {
      const fullKey = lic.key_encrypted ? decryptText(lic.key_encrypted) : null
      const displayStatus = computeDisplayStatus(lic)
      return {
        ...lic,
        full_key: fullKey,
        display_status: displayStatus,
      }
    })

    const filtered = mapped.filter((lic: any) => {
      if (statusFilter !== 'all' && lic.display_status !== statusFilter) {
        return false
      }
      if (!searchLower) return true
      return (
        lic.key_prefix?.toLowerCase().includes(searchLower) ||
        lic.full_key?.toLowerCase().includes(searchLower) ||
        (searchHash && lic.key_hash === searchHash) ||
        lic.products?.name?.toLowerCase().includes(searchLower) ||
        lic.profiles?.email?.toLowerCase().includes(searchLower) ||
        lic.profiles?.full_name?.toLowerCase().includes(searchLower) ||
        lic.notes?.toLowerCase().includes(searchLower)
      )
    })

    return NextResponse.json({ licenses: filtered })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 })
  }
}

const createKeysSchema = z.object({
  product_id: z.string().min(1),
  plan_id: z.string().optional().nullable(),
  duration_days: z.number().int().min(0).max(36500).default(30),
  max_devices: z.number().int().min(1).max(999).default(1),
  quantity: z.number().int().min(1).max(100).default(1),
  notes: z.string().max(500).optional().nullable(),
  user_email: z.string().optional().nullable(),
})

// POST: Tạo key lẻ hoặc hàng loạt (hạn dùng tính từ lúc khách nhập key lần đầu)
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin()
    const body = await request.json()
    const validation = createKeysSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Dữ liệu tạo key không hợp lệ', details: validation.error.flatten() },
        { status: 400 }
      )
    }

    const { product_id, plan_id, duration_days, max_devices, quantity, notes, user_email } =
      validation.data
    const supabase = await createAdminClient()

    let targetUserId: string | null = null
    if (user_email && user_email.trim()) {
      const { data: targetProfile } = await (supabase.from('profiles') as any)
        .select('id')
        .eq('email', user_email.trim().toLowerCase())
        .maybeSingle()
      if (targetProfile) {
        targetUserId = targetProfile.id
      }
    }

    const generatedKeys: Array<{ full_key: string; key_prefix: string; key_hash: string }> = []
    const dbInserts = []

    for (let i = 0; i < quantity; i++) {
      const rawKey = generateSecureLicenseKey()
      const keyHash = hashLicenseKey(rawKey)
      const keyPrefix = getKeyPrefix(rawKey)
      const keyEncrypted = encryptText(rawKey)

      generatedKeys.push({ full_key: rawKey, key_prefix: keyPrefix, key_hash: keyHash })
      dbInserts.push({
        key_hash: keyHash,
        key_prefix: keyPrefix,
        key_encrypted: keyEncrypted,
        product_id,
        plan_id: plan_id || null,
        user_id: targetUserId,
        duration_days,
        activated_at: null,
        expires_at: null, // Tính từ lúc khách nhập key lần đầu vào tool
        status: 'active',
        max_devices,
        notes: notes?.trim() || null,
      })
    }

    const { error: insertError } = await (supabase.from('licenses') as any).insert(dbInserts)

    if (insertError) {
      console.error('Lỗi khi lưu keys:', insertError)
      return NextResponse.json({ error: 'Không thể lưu keys vào database' }, { status: 500 })
    }

    await logAdminAudit({
      adminId: admin.user.id,
      action: 'admin_bulk_generate_keys',
      entityType: 'license',
      entityId: product_id,
      metadata: {
        quantity,
        duration_days,
        max_devices,
        notes: notes || null,
        target_user_id: targetUserId,
      },
    })

    return NextResponse.json({
      success: true,
      message: `Đã sinh thành công ${quantity} License Key!`,
      keys: generatedKeys,
    })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}

// PATCH: Khóa/Mở khóa, gia hạn, hoặc reset máy tính
export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin()
    const { license_id, action, extend_days } = await request.json()

    if (!license_id || !action) {
      return NextResponse.json({ error: 'Thiếu thông tin' }, { status: 400 })
    }

    const supabase = await createAdminClient()

    if (action === 'toggle_status') {
      const { data: lic } = await (supabase.from('licenses') as any)
        .select('status')
        .eq('id', license_id)
        .single()

      const newStatus = lic?.status === 'locked' ? 'active' : 'locked'
      await (supabase.from('licenses') as any)
        .update({ status: newStatus })
        .eq('id', license_id)

      await logAdminAudit({
        adminId: admin.user.id,
        action: newStatus === 'locked' ? 'admin_lock_license' : 'admin_unlock_license',
        entityType: 'license',
        entityId: license_id,
        metadata: { old_status: lic?.status, new_status: newStatus },
      })

      return NextResponse.json({ success: true, new_status: newStatus })
    }

    if (action === 'extend') {
      const days = Math.max(1, Number(extend_days || 30))
      const { data: lic } = await (supabase.from('licenses') as any)
        .select('expires_at, activated_at, duration_days')
        .eq('id', license_id)
        .single()

      if (!lic?.activated_at) {
        // Key chưa dùng -> cộng thêm vào duration_days (trừ trường hợp vĩnh viễn = 0)
        const currentDuration = Number(lic?.duration_days || 0)
        if (currentDuration > 0) {
          await (supabase.from('licenses') as any)
            .update({ duration_days: currentDuration + days, status: 'active' })
            .eq('id', license_id)
        }
        await logAdminAudit({
          adminId: admin.user.id,
          action: 'admin_extend_license',
          entityType: 'license',
          entityId: license_id,
          metadata: { extend_days: days, mode: 'duration_days' },
        })
        return NextResponse.json({ success: true, duration_days: currentDuration + days })
      }

      let baseDate = new Date()
      if (lic?.expires_at && new Date(lic.expires_at).getTime() > Date.now()) {
        baseDate = new Date(lic.expires_at)
      }
      baseDate.setDate(baseDate.getDate() + days)

      await (supabase.from('licenses') as any)
        .update({ expires_at: baseDate.toISOString(), status: 'active' })
        .eq('id', license_id)

      await logAdminAudit({
        adminId: admin.user.id,
        action: 'admin_extend_license',
        entityType: 'license',
        entityId: license_id,
        metadata: { extend_days: days, new_expires_at: baseDate.toISOString() },
      })

      return NextResponse.json({ success: true, expires_at: baseDate.toISOString() })
    }

    if (action === 'reset_devices') {
      await (supabase.from('activations') as any).delete().eq('license_id', license_id)

      await logAdminAudit({
        adminId: admin.user.id,
        action: 'admin_reset_license_devices',
        entityType: 'license',
        entityId: license_id,
      })

      return NextResponse.json({ success: true, message: 'Đã reset toàn bộ thiết bị' })
    }

    return NextResponse.json({ error: 'Action không hợp lệ' }, { status: 400 })
  } catch (err: any) {
    if (err?.message === 'UNAUTHORIZED_ADMIN_ONLY' || err?.message === 'ADMIN_2FA_REQUIRED') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 })
  }
}
