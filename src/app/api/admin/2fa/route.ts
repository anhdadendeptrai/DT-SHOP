import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { requireAdminIdentityOnly, logAdminAudit } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import {
  generateTotpSecret,
  generateTotpUri,
  verifyTotpToken,
  generateBackupCodes,
} from '@/lib/totp'
import { encryptText, decryptText } from '@/lib/encryption'
import { createAdminSessionToken } from '@/lib/admin-session'
import { checkRateLimit } from '@/lib/rate-limit'

function hashBackupCode(code: string): string {
  return crypto
    .createHash('sha256')
    .update(code.trim().toUpperCase())
    .digest('hex')
}

// GET: Lấy trạng thái 2FA của Admin
export async function GET() {
  try {
    const auth = await requireAdminIdentityOnly()
    const supabase = await createAdminClient()

    const { data: record } = await (supabase.from('admin_2fa') as any)
      .select('is_enabled, created_at')
      .eq('user_id', auth.user.id)
      .maybeSingle()

    return NextResponse.json({
      enabled: Boolean(record?.is_enabled),
      createdAt: record?.created_at,
    })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED_ADMIN_ONLY') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST: Setup, Enable hoặc Verify 2FA
export async function POST(request: Request) {
  try {
    const auth = await requireAdminIdentityOnly()
    const supabase = await createAdminClient()
    const body = await request.json().catch(() => ({}))
    const action = body.action // 'setup' | 'enable' | 'verify'

    // Rate limit xác thực 2FA: tối đa 5 lần / 5 phút để chống brute-force OTP 6 số
    if (action === 'verify' || action === 'enable') {
      const rl = checkRateLimit(`admin_2fa:${auth.user.id}`, 5, 5 * 60_000)
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Quá nhiều lần thử sai. Vui lòng đợi ${rl.retryAfterSeconds} giây.` },
          { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
        )
      }
    }

    // 1. Setup: Khởi tạo secret mới (mã hóa AES-256-GCM) và backup codes (lưu dạng SHA-256 hash)
    if (action === 'setup') {
      // Nếu đã kích hoạt 2FA rồi thì không cho ghi đè secret chưa xác thực
      const { data: existing } = await (supabase.from('admin_2fa') as any)
        .select('is_enabled')
        .eq('user_id', auth.user.id)
        .maybeSingle()

      if (existing?.is_enabled) {
        return NextResponse.json(
          { error: '2FA đã được kích hoạt trước đó. Không thể thiết lập lại khi chưa xác thực.' },
          { status: 400 }
        )
      }

      const secret = generateTotpSecret()
      const plainBackupCodes = generateBackupCodes(8)
      const hashedBackupCodes = plainBackupCodes.map(hashBackupCode)
      const encryptedSecret = encryptText(secret)
      const qrUri = generateTotpUri({
        secret,
        accountName: auth.user.email || 'admin@dtshop.vn',
      })

      await (supabase.from('admin_2fa') as any).upsert({
        user_id: auth.user.id,
        secret: encryptedSecret,
        is_enabled: false,
        backup_codes: hashedBackupCodes,
      })

      // Chỉ trả về plaintext backupCodes một lần duy nhất lúc setup
      return NextResponse.json({
        secret,
        qrUri,
        backupCodes: plainBackupCodes,
      })
    }

    // 2. Enable: Xác nhận mã lần đầu để kích hoạt 2FA
    if (action === 'enable') {
      const { code } = body
      if (!code) {
        return NextResponse.json({ error: 'Vui lòng nhập mã 6 số từ Google Authenticator' }, { status: 400 })
      }

      const { data: record } = await (supabase.from('admin_2fa') as any)
        .select('*')
        .eq('user_id', auth.user.id)
        .single()

      if (!record || !record.secret) {
        return NextResponse.json({ error: 'Chưa khởi tạo thiết lập 2FA' }, { status: 400 })
      }

      const plainSecret = decryptText(record.secret)
      const isValid = verifyTotpToken(code, plainSecret)
      if (!isValid) {
        return NextResponse.json({ error: 'Mã xác thực không chính xác hoặc đã hết hạn' }, { status: 400 })
      }

      await (supabase.from('admin_2fa') as any)
        .update({ is_enabled: true })
        .eq('user_id', auth.user.id)

      await logAdminAudit({
        adminId: auth.user.id,
        action: 'admin_enable_2fa',
        entityType: 'auth',
        entityId: auth.user.id,
      })

      const sessionToken = await createAdminSessionToken({
        userId: auth.user.id,
        email: auth.user.email || '',
        totpVerified: true,
        lastActive: Date.now(),
      })

      const response = NextResponse.json({
        success: true,
        message: 'Đã kích hoạt bảo mật 2 lớp 2FA TOTP thành công!',
      })

      response.cookies.set('dt_admin_session', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 60,
        path: '/',
      })

      return response
    }

    // 3. Verify: Xác thực phiên 30 phút bằng mã TOTP hoặc mã dự phòng (so sánh SHA-256 hash)
    if (action === 'verify') {
      const { code } = body
      if (!code) {
        return NextResponse.json({ error: 'Vui lòng nhập mã 6 số hoặc mã dự phòng' }, { status: 400 })
      }

      const { data: record } = await (supabase.from('admin_2fa') as any)
        .select('*')
        .eq('user_id', auth.user.id)
        .single()

      if (!record || !record.is_enabled) {
        return NextResponse.json(
          { error: 'Tài khoản admin bắt buộc phải kích hoạt 2FA trước khi sử dụng' },
          { status: 400 }
        )
      }

      const plainSecret = decryptText(record.secret)
      let isValid = verifyTotpToken(code, plainSecret)

      let usedBackupCode = false
      const inputHash = hashBackupCode(String(code))
      if (!isValid && record.backup_codes?.includes(inputHash)) {
        isValid = true
        usedBackupCode = true
        const remainingHashes = record.backup_codes.filter((h: string) => h !== inputHash)
        await (supabase.from('admin_2fa') as any)
          .update({ backup_codes: remainingHashes })
          .eq('user_id', auth.user.id)
      }

      if (!isValid) {
        await logAdminAudit({
          adminId: auth.user.id,
          action: 'admin_2fa_verify_failed',
          entityType: 'auth',
          entityId: auth.user.id,
        })
        return NextResponse.json({ error: 'Mã xác thực không hợp lệ' }, { status: 400 })
      }

      const sessionToken = await createAdminSessionToken({
        userId: auth.user.id,
        email: auth.user.email || '',
        totpVerified: true,
        lastActive: Date.now(),
      })

      const response = NextResponse.json({
        success: true,
        message: usedBackupCode
          ? 'Đã xác thực thành công bằng mã dự phòng'
          : 'Xác thực 2FA thành công!',
      })

      response.cookies.set('dt_admin_session', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 60,
        path: '/',
      })

      return response
    }

    return NextResponse.json({ error: 'Action không hợp lệ' }, { status: 400 })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED_ADMIN_ONLY') {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
