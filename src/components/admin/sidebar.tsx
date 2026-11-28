'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  Package,
  Key,
  ShoppingBag,
  Users,
  MessageSquare,
  FileText,
  Briefcase,
  Info,
  History,
  ShieldCheck,
  Settings,
  Home,
  LogOut,
  ChevronRight,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface AdminSidebarProps {
  onCloseMobile?: () => void
  userEmail?: string
  adminBasePath?: string
  require2fa?: boolean
}

export function AdminSidebar({
  onCloseMobile,
  userEmail,
  adminBasePath = '',
  require2fa = false,
}: AdminSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [pendingOrdersCount, setPendingOrdersCount] = useState<number>(0)

  useEffect(() => {
    let active = true
    async function loadPendingCount() {
      try {
        const res = await fetch('/api/admin/orders?countOnly=1')
        const data = await res.json()
        if (active && res.ok && typeof data.pendingCount === 'number') {
          setPendingOrdersCount(data.pendingCount)
        }
      } catch {}
    }
    loadPendingCount()
    const timer = setInterval(loadPendingCount, 60000)
    const handleRefresh = () => {
      loadPendingCount()
    }
    window.addEventListener('dt-admin-orders-updated', handleRefresh)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener('dt-admin-orders-updated', handleRefresh)
    }
  }, [])

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const makeUrl = (path: string) => {
    if (!adminBasePath) return path || '/'
    if (!path || path === '/') return adminBasePath
    return `${adminBasePath}${path}`
  }

  const navItems = [
    { label: 'Tổng quan', path: '/', icon: LayoutDashboard },
    {
      label: pendingOrdersCount > 0 ? `Đơn hàng (${pendingOrdersCount})` : 'Đơn hàng',
      path: '/orders',
      icon: ShoppingBag,
      badge: pendingOrdersCount,
    },
    { label: 'Sản phẩm & Gói', path: '/products', icon: Package },
    { label: 'License Keys', path: '/keys', icon: Key },
    { label: 'Người dùng', path: '/users', icon: Users },
    { label: 'Yêu cầu báo giá', path: '/quotes', icon: MessageSquare },
    { label: 'Quản lý Blog', path: '/blog', icon: FileText },
    { label: 'Quản lý Dịch vụ', path: '/services', icon: Briefcase },
    { label: 'Trang Giới thiệu', path: '/about', icon: Info },
    { label: 'Cài đặt Zalo & Hệ thống', path: '/settings', icon: Settings },
    ...(require2fa
      ? [{ label: 'Bảo mật 2FA TOTP', path: '/2fa', icon: ShieldCheck }]
      : []),
    { label: 'Nhật ký (Audit Logs)', path: '/logs', icon: History },
  ]

  return (
    <aside className="w-64 h-full flex flex-col bg-white dark:bg-surface border-r border-border select-none">
      {/* Brand Header */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-border">
        <Link href={makeUrl('/')} className="flex items-center gap-2.5">
          <img
            src="/images/logo-icon.png"
            alt="DT SHOP Logo"
            className="h-8 w-8 rounded-lg object-contain shadow-sm"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight text-foreground">
                DT SHOP
              </span>
              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-primary text-white">
                ADMIN
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground block -mt-0.5">
              Hệ thống quản trị
            </span>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="md:hidden p-1 rounded-lg text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const fullHref = makeUrl(item.path)
          const isExactHome = item.path === '/'
          const isActive = isExactHome
            ? pathname === fullHref || pathname === '/admin-portal'
            : pathname.includes(item.path)

          return (
            <Link
              key={item.path}
              href={fullHref}
              prefetch={false}
              onClick={onCloseMobile}
              className={cn(
                'flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all',
                isActive
                  ? 'bg-primary text-white shadow-sm font-bold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface dark:hover:bg-dark'
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    isActive ? 'text-white' : item.badge ? 'text-red-500' : 'text-muted-foreground'
                  )}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge && item.badge > 0 ? (
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-full text-[10px] font-black shrink-0',
                    isActive ? 'bg-white text-primary' : 'bg-red-600 text-white animate-pulse'
                  )}
                >
                  {item.badge}
                </span>
              ) : (
                isActive && <ChevronRight className="h-3.5 w-3.5 text-white/80 shrink-0" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer Info & Links */}
      <div className="p-3 border-t border-border space-y-1">
        <Link
          href="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface dark:hover:bg-dark transition-colors"
        >
          <Home className="h-4 w-4" />
          <span>Về trang bán hàng</span>
        </Link>

        <div className="pt-2 px-3 pb-1">
          <div className="text-[11px] text-muted-foreground truncate">
            Admin: <strong className="text-foreground">{userEmail || 'admin'}</strong>
          </div>
        </div>

        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors text-left"
        >
          <LogOut className="h-4 w-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  )
}
