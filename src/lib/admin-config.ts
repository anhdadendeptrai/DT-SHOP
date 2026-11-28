/**
 * Kiểm tra xem có bắt buộc xác thực 2FA TOTP cho Admin hay không.
 * Đặt ADMIN_REQUIRE_2FA=true để bật lại lớp 2FA sau khi đăng nhập Google.
 */
export function isAdmin2faRequired(): boolean {
  return process.env.ADMIN_REQUIRE_2FA === 'true'
}

/**
 * Cấu hình đường dẫn Quản trị viên (Admin)
 * Được định cấu hình qua biến môi trường ADMIN_PATH (Mặc định: /quantri-x9k2)
 */
export function getAdminBasePath(): string {
  const envPath = process.env.ADMIN_PATH || process.env.NEXT_PUBLIC_ADMIN_PATH || '/quantri-x9k2'
  let clean = envPath.trim()
  if (!clean.startsWith('/')) clean = '/' + clean
  if (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1)
  return clean
}

/**
 * Kiểm tra xem request có đến từ subdomain admin.* hay không
 */
export function isSubdomainAdmin(host?: string | null): boolean {
  if (!host) return false
  const cleanHost = host.toLowerCase().split(':')[0]
  return cleanHost.startsWith('admin.')
}

/**
 * Trả về link chuẩn cho Admin dựa theo hostname hiện tại (hỗ trợ subdomain hoặc ADMIN_PATH)
 */
export function getAdminUrl(subpath: string = '', isSubdomain: boolean = false): string {
  let cleanSub = subpath.trim()
  if (!cleanSub.startsWith('/')) cleanSub = '/' + cleanSub
  if (cleanSub === '/') cleanSub = ''

  if (isSubdomain) {
    return cleanSub || '/'
  }

  const base = getAdminBasePath()
  return `${base}${cleanSub}`
}
