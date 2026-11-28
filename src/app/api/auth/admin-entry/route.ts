import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { requireAdminIdentityOnly } from '@/lib/auth'
import { getAdminUrl, isSubdomainAdmin } from '@/lib/admin-config'

/**
 * Endpoint bảo mật chỉ trả về đường dẫn Admin cho phiên đã xác thực quyền Admin.
 * Mọi người dùng chưa đăng nhập hoặc không phải Admin đều nhận 404 để tránh lộ đường dẫn.
 */
export async function GET() {
  try {
    await requireAdminIdentityOnly()
    const reqHeaders = await headers()
    const host = reqHeaders.get('host') || ''
    const isSubdomain = isSubdomainAdmin(host)
    const adminPath = getAdminUrl('/', isSubdomain)

    return NextResponse.json(
      { adminPath },
      { headers: { 'Cache-Control': 'no-store, private' } }
    )
  } catch {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 })
  }
}
