import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { createClient as createServerSupabase, createAdminClient } from '@/lib/supabase/server'
import { verifyAdminSessionToken } from '@/lib/admin-session'
import { isAdmin2faRequired } from '@/lib/admin-config'
import type { Profile } from '@/types'

export function getAdminEmails(): string[] {
  const envEmails = process.env.ADMIN_EMAILS ?? ''
  return envEmails
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function isEmailAdmin(email?: string | null): boolean {
  if (!email) return false
  const admins = getAdminEmails()
  return admins.includes(email.trim().toLowerCase())
}

export function isIpAllowedForAdmin(ip?: string | null): boolean {
  const allowlistEnv = process.env.ADMIN_IP_ALLOWLIST
  if (!allowlistEnv || !allowlistEnv.trim()) {
    return true
  }

  if (!ip) return false

  const allowedIps = allowlistEnv
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  const cleanIp = ip.trim().replace(/^::ffff:/, '')

  return allowedIps.some((allowed) => {
    return allowed === cleanIp || allowed === '*' || allowed === '127.0.0.1' || allowed === '::1'
  })
}

export const getCurrentUser = cache(async () => {
  try {
    const supabase = await createServerSupabase()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) return null

    const shouldBeAdmin = isEmailAdmin(user.email)

    const { data: rawProfile } = await supabase
      .from('profiles')
      .select('id, email, full_name, avatar_url, role, created_at, updated_at')
      .eq('id', user.id)
      .single()

    const profile = rawProfile as unknown as Profile | null

    if (profile && shouldBeAdmin && profile.role !== 'admin') {
      const adminClient = await createAdminClient()
      await adminClient
        .from('profiles')
        // @ts-expect-error role update
        .update({ role: 'admin' })
        .eq('id', user.id)
      profile.role = 'admin'
    }

    return {
      user,
      profile,
      isAdmin: shouldBeAdmin || profile?.role === 'admin',
    }
  } catch {
    return null
  }
})

/**
 * Kiểm tra nhanh quyền Admin (bỏ qua query bảng profiles nếu email đã nằm trong ADMIN_EMAILS)
 */
export async function requireAdminIdentityOnly() {
  const reqHeaders = await headers()
  const clientIp =
    reqHeaders.get('x-forwarded-for')?.split(',')[0].trim() ||
    reqHeaders.get('x-real-ip') ||
    '127.0.0.1'

  if (!isIpAllowedForAdmin(clientIp)) {
    throw new Error('UNAUTHORIZED_ADMIN_ONLY')
  }

  const supabase = await createServerSupabase()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('UNAUTHORIZED_ADMIN_ONLY')
  }

  if (isEmailAdmin(user.email)) {
    return { user, profile: null as Profile | null, isAdmin: true }
  }

  const { data: rawProfile } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, role')
    .eq('id', user.id)
    .single()

  const profile = rawProfile as unknown as Profile | null
  if (profile?.role !== 'admin') {
    throw new Error('UNAUTHORIZED_ADMIN_ONLY')
  }

  return { user, profile, isAdmin: true }
}

/**
 * Guard đầy đủ cho mọi API/Server Action nhạy cảm của Admin
 */
export async function requireAdmin() {
  const authData = await requireAdminIdentityOnly()

  if (isAdmin2faRequired()) {
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get('dt_admin_session')?.value
    const session = await verifyAdminSessionToken(sessionToken)

    if (!session || !session.totpVerified || session.userId !== authData.user.id) {
      throw new Error('ADMIN_2FA_REQUIRED')
    }
  }

  return authData
}

/**
 * Ghi nhật ký hoạt động nhạy cảm của Admin (Audit Log)
 */
export async function logAdminAudit({
  adminId,
  action,
  entityType,
  entityId,
  metadata = {},
  ipAddress,
}: {
  adminId: string
  action: string
  entityType: string
  entityId?: string | null
  metadata?: Record<string, any>
  ipAddress?: string | null
}) {
  try {
    const supabase = await createAdminClient()
    await (supabase.from('audit_logs') as any).insert({
      user_id: adminId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
      ip_address: ipAddress,
    })
  } catch (err) {
    console.error('Lỗi khi ghi audit log:', err)
  }
}
