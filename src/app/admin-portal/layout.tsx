import { notFound } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { AdminLayoutClient } from '@/components/admin/admin-layout-client'
import { getAdminBasePath, isAdmin2faRequired, isSubdomainAdmin } from '@/lib/admin-config'
import { headers } from 'next/headers'

export const metadata = {
  title: {
    default: 'Quản trị hệ thống | DT SHOP',
    template: '%s | Quản trị DT SHOP',
  },
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const auth = await getCurrentUser()

  // Bảo mật thật: người không phải admin nhận trang 404 như không tồn tại
  if (!auth || !auth.isAdmin) {
    notFound()
  }

  const reqHeaders = await headers()
  const host = reqHeaders.get('host') || ''
  const adminBasePath = isSubdomainAdmin(host) ? '' : getAdminBasePath()

  return (
    <AdminLayoutClient
      userEmail={auth.user.email ?? ''}
      adminBasePath={adminBasePath}
      require2fa={isAdmin2faRequired()}
    >
      {children}
    </AdminLayoutClient>
  )
}
