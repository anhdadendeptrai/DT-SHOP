'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import {
  Menu,
  X,
  User,
  LogIn,
  LogOut,
  Key,
  Shield,
  ShoppingBag,
  ChevronDown,
} from 'lucide-react'
import { ThemeToggle } from './theme-toggle'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const navItems = [
  { label: 'Trang chủ', href: '/' },
  { label: 'Cửa hàng', href: '/store' },
  { label: 'Dịch vụ', href: '/services' },
  { label: 'Blog', href: '/blog' },
  { label: 'Giới thiệu', href: '/about' },
]

interface UserSessionInfo {
  id: string
  email: string
  full_name: string
  avatar_url?: string | null
  role: 'user' | 'admin'
}

export function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [user, setUser] = useState<UserSessionInfo | null>(null)
  const [adminPath, setAdminPath] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const supabase = createClient()

    async function checkUser() {
      try {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser()

        if (authUser) {
          const { data: rawProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', authUser.id)
            .single()

          const profile = rawProfile as unknown as {
            full_name?: string | null
            avatar_url?: string | null
            role?: 'user' | 'admin'
          } | null

          const role = profile?.role || 'user'
          setUser({
            id: authUser.id,
            email: authUser.email ?? '',
            full_name:
              profile?.full_name ||
              authUser.user_metadata?.full_name ||
              authUser.email?.split('@')[0] ||
              'Khách hàng',
            avatar_url: profile?.avatar_url || authUser.user_metadata?.avatar_url,
            role,
          })

          if (role === 'admin') {
            fetch('/api/auth/admin-entry')
              .then((res) => (res.ok ? res.json() : null))
              .then((data) => {
                if (data?.adminPath) setAdminPath(data.adminPath)
              })
              .catch(() => {})
          } else {
            setAdminPath(null)
          }
        } else {
          setUser(null)
          setAdminPath(null)
        }
      } catch {
        setUser(null)
        setAdminPath(null)
      } finally {
        setLoading(false)
      }
    }

    checkUser()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkUser()
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
    setDropdownOpen(false)
    router.push('/')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-white/90 backdrop-blur-md dark:bg-dark/90 dark:border-border">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/images/logo-icon.png"
            alt="DT SHOP Logo"
            className="h-9 w-9 rounded-lg object-contain shadow-sm"
          />
          <span className="text-lg font-bold tracking-tight text-foreground">
            SHOP
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors',
                pathname === item.href
                  ? 'text-primary bg-primary/10 font-bold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface dark:hover:bg-surface'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right side controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          {!loading && (
            <>
              {user ? (
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-border hover:bg-surface transition-colors focus:outline-none"
                    aria-label="Menu tài khoản"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs uppercase">
                      {user.full_name ? user.full_name[0] : 'U'}
                    </div>
                    <span className="hidden lg:inline-block text-xs font-semibold max-w-[120px] truncate text-foreground">
                      {user.full_name}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-border bg-white dark:bg-surface shadow-2xl py-1.5 z-50 animate-fade-in">
                      <div className="px-3.5 py-2.5 border-b border-border">
                        <p className="text-xs font-bold text-foreground truncate">
                          {user.full_name}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {user.email}
                        </p>
                        {user.role === 'admin' && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary/15 text-primary">
                            Quản trị viên (Admin)
                          </span>
                        )}
                      </div>

                      <div className="py-1">
                        <Link
                          href="/account/orders"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-surface dark:hover:bg-dark transition-colors"
                        >
                          <ShoppingBag className="h-4 w-4 text-primary" />
                          Đơn hàng của tôi
                        </Link>

                        <Link
                          href="/account"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface dark:hover:bg-dark transition-colors"
                        >
                          <Key className="h-4 w-4 text-muted-foreground" />
                          Kho License Key của tôi
                        </Link>

                        <Link
                          href="/account"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-foreground hover:bg-surface dark:hover:bg-dark transition-colors"
                        >
                          <User className="h-4 w-4 text-muted-foreground" />
                          Tài khoản
                        </Link>

                        {user.role === 'admin' && adminPath && (
                          <Link
                            href={adminPath}
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary/10 transition-colors"
                          >
                            <Shield className="h-4 w-4" />
                            Trang Quản trị Admin
                          </Link>
                        )}
                      </div>

                      <div className="border-t border-border pt-1">
                        <button
                          onClick={handleSignOut}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors text-left"
                        >
                          <LogOut className="h-4 w-4" />
                          Đăng xuất
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Button size="sm" asChild className="hidden sm:inline-flex">
                  <Link href="/auth/login">
                    <LogIn className="h-4 w-4" />
                    Đăng nhập
                  </Link>
                </Button>
              )}
            </>
          )}

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-lg text-foreground hover:bg-surface transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-white dark:bg-dark px-4 pb-4 animate-fade-in">
          <nav className="flex flex-col gap-1 pt-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  pathname === item.href
                    ? 'text-primary bg-primary/10 font-bold'
                    : 'text-foreground hover:bg-surface'
                )}
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-3 pt-3 border-t border-border flex flex-col gap-2">
              {user ? (
                <>
                  <div className="px-3 py-1.5 text-xs text-muted-foreground">
                    Đăng nhập: <strong className="text-foreground">{user.full_name}</strong>
                  </div>

                  <Button variant="outline" size="sm" asChild onClick={() => setMobileOpen(false)} className="justify-start">
                    <Link href="/account/orders">
                      <ShoppingBag className="h-4 w-4 text-primary" />
                      Đơn hàng của tôi
                    </Link>
                  </Button>

                  <Button variant="outline" size="sm" asChild onClick={() => setMobileOpen(false)} className="justify-start">
                    <Link href="/account">
                      <Key className="h-4 w-4 text-primary" />
                      Kho License Key của tôi
                    </Link>
                  </Button>

                  {user.role === 'admin' && adminPath && (
                    <Button size="sm" asChild onClick={() => setMobileOpen(false)} className="justify-start">
                      <Link href={adminPath}>
                        <Shield className="h-4 w-4" />
                        Quản trị (Admin)
                      </Link>
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-600 justify-start px-3"
                    onClick={() => {
                      setMobileOpen(false)
                      handleSignOut()
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </Button>
                </>
              ) : (
                <Button size="sm" asChild onClick={() => setMobileOpen(false)}>
                  <Link href="/auth/login">
                    <LogIn className="h-4 w-4" />
                    Đăng nhập Google
                  </Link>
                </Button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
